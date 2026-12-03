# Review · 001 Period planner v1

## Pre-implementation analysis (phase 4)

First pass on 2026-11-11 at commit `ef3e852` (branch `001-planificador-v1-spec`), with a clean context. Inputs: `spec.md`, `plan.md`, `tasks.md`, ADR-004, `source-en.md`, `AGENTS.md`, `docs/constitution.md`, `docs/architecture.md`, `docs/security.md`, `eslint.config.js`, `scripts/check-traceability.mjs`, `scripts/verify.sh`, `jest.config.js`, `stryker.config.json` and `.github/workflows/verify.yml`.

Second pass on 2026-11-11 at commit `b7b4b9a` (same branch), by a new reviewer with a clean context. Inputs: the same files, plus `package.json`. Every first-pass finding was checked against the current files, and P-21 to P-29 are new.

Third pass on 2026-11-11 at commit `2dd63d0` (same branch), a short pass by a new reviewer with a clean context. Inputs: `spec.md`, `plan.md`, `tasks.md`, ADR-004, `AGENTS.md`, `docs/constitution.md` and `docs/architecture.md`. It checks P-21 to P-29 and repeats the coverage and consistency checks; P-30 is new. `tasks.md` was renumbered (T001–T079, review P-27), so the findings of the first and second passes quote the old task numbers.

| #    | Finding                                                         | Severity  | Status                               |
| ---- | --------------------------------------------------------------- | --------- | ------------------------------------ |
| P-01 | Layers: ui and data would have to call domain functions         | Important | Fixed                                |
| P-02 | `src/data/test-database.ts` imports `better-sqlite3`            | Important | Fixed                                |
| P-03 | Plan decisions add behaviour that is not in the spec            | Important | Fixed                                |
| P-04 | Principle 5: iOS backups undecided, check says Yes              | Important | Fixed                                |
| P-05 | RF-082 forbids a save button, but forms use «Guardar»           | Important | Fixed                                |
| P-06 | Brute-force oracle for RF-067 is vacuous as planned             | Important | Fixed                                |
| P-07 | `babel-plugin-inline-import` is unmaintained                    | Important | Fixed                                |
| P-08 | Mutation testing may exceed the 30-minute CI limit              | Important | Fixed                                |
| P-09 | Plan and tasks still call the answers pending                   | Minor     | Fixed (one leftover, see P-22)       |
| P-10 | Examples leave the rest of the grid undefined                   | Minor     | Fixed (one leftover, see P-24)       |
| P-11 | Some tasks are likely longer than three hours                   | Minor     | Fixed (new candidates, P-27)         |
| P-12 | Small mismatches between plan and tasks                         | Minor     | Fixed                                |
| P-13 | Spec bookkeeping: US2 list, RF-074, Q20                         | Minor     | Fixed                                |
| P-14 | Code names drift from the glossary                              | Minor     | Fixed                                |
| P-15 | ADR-004 loose ends                                              | Minor     | Fixed (new stale text, P-29)         |
| P-16 | Some RFs are traced only by manual Maestro flows                | Minor     | Accepted (with plan approval)        |
| P-17 | D2 interim gap missing from the constitution check              | Minor     | Fixed                                |
| P-18 | Undo after a player is removed and re-added                     | Minor     | Fixed                                |
| P-19 | Tablet height budget for RF-081                                 | Minor     | Fixed                                |
| P-20 | Contradictory wording of the RF-061 property                    | Minor     | Fixed                                |
| P-21 | "Leaving the match" undefined: undo history vs child routes     | Important | Fixed (one gap left, see P-30)       |
| P-22 | Android Back (D46) not carried into the plan and tasks          | Minor     | Fixed                                |
| P-23 | Interface texts the plan needs that are not in the approved set | Minor     | Fixed (texts approved with the plan) |
| P-24 | E-007 claims a whole grid but leaves P6 and subs open           | Minor     | Fixed                                |
| P-25 | RF-081 says nothing about more than 12 players on a tablet      | Minor     | Fixed                                |
| P-26 | Match edit screen mixes «Guardar» with an at-once format change | Minor     | Fixed                                |
| P-27 | T023 and T030 are likely longer than three hours                | Minor     | Fixed                                |
| P-28 | New folders missing from the architecture "Structure"           | Minor     | Fixed                                |
| P-29 | ADR-004 stale numbers                                           | Minor     | Fixed                                |
| P-30 | Back from a newly created match lands on the new-match form     | Important | Fixed in plan, T040, T044, T048      |

### Second pass: status of P-01 to P-20

- **P-01 Fixed.** `src/state/` publishes `MatchView` (columns, rows with counters and red flags, cells with state and light red, legend, format options, players to add, replaceable starters), `MatchListItem` with dates already formatted, and `formatOptions`. Repositories return plain records, and state narrows them with `isFormat` and sorts them with the domain comparators. Against the `boundaries` policies in `eslint.config.js`, every planned import is allowed: app and ui import state values and domain types, state imports domain and data, and data imports only domain types and the `expo-sqlite` and `drizzle-orm` subpaths.
- **P-02 Fixed.** The helper is `tests/support/test-database.ts`. It matches `TEST_FILES` (`tests/**`), it is not a `*.test.ts` file, so Jest does not run it as a suite, and it is outside `collectCoverageFrom`.
- **P-03 Fixed.** Plan decisions 1–8 and the extra task behaviours are recorded in the spec as RF-083–RF-088, E-020–E-032 and clarifications D37–D47, and the texts table includes `error.saveFailed`, the header marks and `match.clearTime`. Leftovers are in P-23, P-25 and P-26.
- **P-04 Fixed.** RF-088 and E-028 were added. The config plugin covers Android `dataExtractionRules`, with `<cloud-backup>` and `<device-transfer>`, and `fullBackupContent`, and adds `isExcludedFromBackup` on the iOS database folder. The constitution check says how, Security audits it in T023, and `docs/security.md` is updated there.
- **P-05 Fixed.** RF-082 separates grid changes and confirmed actions, saved at once, from forms saved with «Guardar». E-029 and D40 were added.
- **P-06 Fixed.** The oracle covers all three formats, with call-ups from the format minimum to 13 and at most 4 X missing. It has a mixed generator with both outcomes guaranteed, and a possible-by-construction generator. Checked by hand: a cyclic assignment gives every player ⌊T/n⌋ or ⌈T/n⌉ X, where T is 15, 25 or 30. That meets both minimums for every in-range call-up (4 periods, 8–12 players: 1–2 played, 1–2 rested; 6 periods, 9–12: 2–3 played, 2–3 rested; 8 periods, 8–12: 2–4 played, 2–4 rested). Circled X go only into cells that were empty in the valid window, so refilling the removed X always works.
- **P-07 Fixed.** The plugin was dropped in favour of `scripts/bundle-migrations.mjs`, with a staleness test.
- **P-08 Fixed.** `jest.stryker.config.js` runs only domain tests, without the budget test and with `numRuns: 100`. It also sets an explicit `timeoutMS` and records the run time at each close, with the incremental-mode fallback (T013, T021).
- **P-09 Fixed.** The plan "Pending" field and the task "Pending:" fields no longer point to pending questions. The exception is T040, see P-22.
- **P-10 Fixed.** The paragraph above the examples says which examples state the whole grid. E-001, E-002, E-005 and E-008–E-010 now fix the call-up and the rest of the grid, E-015 shows the rule-impossible warning, and E-030 was added. The exception is E-007, see P-24.
- **P-11 Fixed** for the tasks it named: the old T016, T019, T031 and T040 were split (now T018–T020, T024–T026, T031 and T040, and T051–T052). T030 is still large, see P-27.
- **P-12 Fixed.** T022 installs every D2 package, `zustand` included. T037 creates the session store before the call-up actions use it. `openCellMenu` and `matches-store.ts` are in the plan's state design. The quick home/away option is `useMyTeamAs` in the draft store, and no domain function is claimed.
- **P-13 Fixed.** US1, US2 and US6 all list RF-001. RF-074 and RF-075 are recorded through review P-13. The Q20 row says the texts are approved.
- **P-14 Fixed.** The plan uses `Team`, `Player`, `Match`, `CallUp`, `Format`, `Period`, `Overtime`, `RuleWindow` and `Mark`. Every new code name is in "Glossary additions" (T002). `Warning` appears as a suffix (`Warnings`, `PeriodWarning`, `CallUpRangeWarning`), which is acceptable.
- **P-15 Fixed.** ADR-004 now names the `NNN-name-spec` branch. T001 sets the spec to "In progress" and adds the numbering rule to `specifier.md`. The D1 scope lists T001, T002 and T013. New stale text is in P-29.
- **P-16 Accepted.** The plan's table "IDs that a machine can only check in part" accepts it explicitly and names the Jest tests and the manual checks. It becomes final when Fernando approves the plan.
- **P-17 Fixed.** The principle 1 row and the D2 checkpoint state the known D2 gap.
- **P-18 Fixed.** Rows are keyed by `CallUpEntryId`, and a re-added player gets a new entry. T014, T017, T019, T035 and T037 test it.
- **P-19 Fixed.** The plan has a height table: 238 pt above the rows and 530 pt left, which is at least 528. The banners are measured with `onLayout`, the grid buttons go in the header on tablets, and T048 and T052 check it. The margin is recorded as a risk.
- **P-20 Fixed.** The property now says "every warning it reports is justified", and there is a separate example for a complete, valid grid.

### New findings (second pass)

- **P-21 · Important.** RF-057 says the undo history "is lost when leaving [the match]". The plan empties it in `closeMatch()`, and T050 lists "leaving the screen empties the history" as a scenario. The plan never says when `closeMatch()` runs. Two flows of the spec happen on child routes of the match:
  - E-026 removes Eva from the call-up on `/matches/[matchId]/call-up` (T041), then presses Undo back on the grid;
  - RF-086 skips the cells of periods that disappeared in a format change, and that change happens on `/matches/[matchId]/edit` (T067).

  If `closeMatch()` runs when the grid screen loses focus or unmounts, which T050's wording invites, the history is empty when the coach comes back. E-026 then fails in the real app, while the state tests of T047 still pass, because they call the store directly. The plan should define "leaving the match" (for example, the match route is popped back to the team or the match list, and opening the call-up, new-player or edit routes is not leaving). T050's scenario should be reworded to match, and T051 or T043 should add a Maestro step for E-026 through the call-up screen. If the intended meaning differs, the Specifier should record it in RF-057.

- **P-22 · Minor.** The plan and the tasks do not fully carry D44–D46.
  - The `choice-dialog.tsx` design describes tapping outside, but not the Android Back button. With React Native `Modal`, that is `onRequestClose`: it must do nothing for confirmations and cancel questions, the replaced-X choice, the reminder and the menu.
  - T040 still has "Pending: Android back button behaviour (plan "Pending", point 2), to be recorded in the spec before approval", but the plan has no such point and D46 settled it.
  - The scenarios of T050, T059, T060, T067, T071 and T072 mention tapping outside but not Back.
  - T060 adds «Cancelar» to the long-press menu, while RF-052 says "the menu always shows the three options". A cancel control is reasonable, but the plan should say it is not a fourth option.
- **P-23 · Minor.** Some interface texts that the plan implies are not in the approved Spanish texts table:
  - the "not found" state of `route-params.ts` and T031 (or the plan should say it goes back silently);
  - the accessible labels of the three cell states (T049), which ESLint checks as JSX attributes;
  - the empty-state text of the "players to add" list (T041).

  Principle 12 and the Specifier's texts table cover these. Add them through the Specifier, or state that the screens show no text there.

- **P-24 · Minor.** The paragraph above the examples says E-007 states the whole grid and that anything not listed is not shown. E-007 does not fix P6, and it does not say "no subs". A circled X in P5 would turn its «!» into «≠», and a sub in P6 with fewer than 5 X would add «≠» on P6, so "Only «!» on P5" depends on how the test fills the grid. Add "no subs; P6 is empty", as E-005 does. By-hand check of E-007 otherwise: P1–P4 hold 20 X across 10 players with at most 5 per period, so each period has exactly 5 X. Every player has 3 possible rests, so no light red cell, and U = 1. With five slots in P5 and ten players able to take one, the window is feasible.
- **P-25 · Minor.** RF-081 says "the whole grid of the format fits in both orientations" on a tablet, and its criterion uses 12 players. RF-010 allows 13 or more. With 44-pt rows, the iPad landscape budget (530 pt) holds only 12. T048 decides that "13 players on a tablet → vertical scroll allowed", which the spec does not say. Record it in RF-081 through the Specifier, as was done for the overtimes in Q19.
- **P-26 · Minor.** RF-082 treats "match details" as a form saved with «Guardar», and "the format change of a saved match, once confirmed" as saved at once. The plan puts both on `/matches/[matchId]/edit`, through `match-form.tsx` and `changeFormat` in the session store. Neither the plan nor T067 says that the format picker there acts on its own (confirmation, then saved at once) and outside «Guardar». They also do not say what the coach sees after confirming a format change and then leaving without «Guardar». T067's scenario "leaving without «Guardar» keeps the saved details" could be read as also reverting the format. State it in the plan's US6 design and in T067.
- **P-27 · Minor.** These two tasks look longer than three hours.
  - T023 covers two Android XML files with manifest attributes, an iOS `AppDelegate.swift` modification with an anchor check and idempotent merge, a Jest test, `prebuild` on both platforms, device checks with `xattr` and `bmgr`, the Security audit and `docs/security.md`. Split it into Android and iOS tasks.
  - T030 covers the root layout, three routes, `team-form.tsx`, `format-picker.tsx`, `input-limits.ts`, `save-error-banner.tsx`, `es.json` and tests. Split it into the list and navigation, then the form and its edit route.

  T001, T019 and T037 are also at the edge. D2 is re-planned before it starts, so only T001 and T019 (D1) need a look now.

- **P-28 · Minor.** The plan creates folders that the "Structure" of `docs/architecture.md` does not list: `plugins/` (config plugin), `tests/support/`, `tests/scripts/`, `tests/plugins/` and `tests/setup/`. Rule 12 asks to respect the structure, and rule 11 asks for an ADR for architecture changes. Add these folders to the structure in the documentation PR, as a consequence of ADR-004 or as a recorded clarification.
- **P-29 · Minor.** In ADR-004, "the next spec continues after the highest ID used so far (today `RF-089` and `E-033`)" reads as if those were the highest IDs used. The highest are `RF-088` and `E-032`, and the next spec starts at `RF-089` and `E-033`. The discarded alternative "spec 001 already has 19 examples" should now say 32.

### Second pass: checks with no finding

- **Coverage:** every RF-001–RF-088 and every E-001–E-032 appears on at least one task checkbox line, which is where `check-traceability.mjs` reads them. Every task ID points to an existing RF and E. T001–T074 are sequential, with no gaps or repeats. No `[DOUBT]` is open (D1–D47 answered and dated). The level, Large, is right.
- **Examples checked by hand** for the new or changed ones:
  - E-001: Juan has U = 0 and the nine others have L = 2 and U = 3; 22 X are needed, between 18 and 27.
  - E-002: P3 shows «≠»; 23 X are needed.
  - E-005: 23 X fit both counts (20 + 3 and 1 + 11 × 2). Pedro has 4 possible rests, and the others have 3. Two slots are left in P5, and Pedro, with L = 1, takes one: feasible.
  - E-008: 26 X are needed, between 18 and 36.
  - E-009: P3 is light red at the minimum of 1; 13 X are needed, between 9 and 18.
  - E-010: 14 X are needed, between 9 and 18.
  - E-015: at most 8 × 3 = 24 of 25 X.
  - E-030: at least 13 × 2 = 26 of 25 X.
  - E-026: the replacement entry keeps Ana's cell after Eva is pruned, so P2 has 4 X.
  - E-031: the overtime entry is pruned on removal, and one press empties Ana's P1.

  All of them match RF-062–RF-067. E-007 also holds once P-24 is fixed.

- **Layers and conventions:** domain functions are pure and never read the clock, and "today" comes from state. `grid-layout.ts` computes only sizes. Input limits are interface constants, not regulation rules. No `react-native` is imported in `src/state/`.
- **Dependencies:** each one has its reason, alternative, licence and security review. `expo-splash-screen`, `@expo/ui` and `react-native-gesture-handler` are already in `package.json`. No new dependency makes network calls.
- **Spec, plan and tasks:** the task numbers quoted in the plan (T013, T020, T023, T024, T027, T032, T033, T038, T043, T048, T051, T052, T055, T060–T062, T068 and T074) match `tasks.md`. The budget numbers (500 calls, 2.5 s) and the mutation settings agree between the plan and T013. The D2 and D3 split agrees with ADR-004.
- **Source coverage:** every item of `source-en.md` maps to an RF, an example or "Out of scope" in the spec's coverage table. Every addition is traced to Q1–Q20, plan decisions 1–9, review findings or D36–D47. The one exception is P-25.

### Third pass: status of P-21 to P-29

Task numbers below are the new ones (T001–T079).

- **P-21 Fixed.** D48 is recorded, and RF-057 now defines leaving the match as "only going back out of it, to the team or to a match list", with criteria for the call-up and the details. The plan section "Leaving the match" runs `closeMatch()` only in the cleanup of the grid screen's mount effect, so it runs when that route is popped and not on blur, and the child routes are always pushed. T046 and T055 state it, T052 tests that the history survives call-up actions, and T055 tests it with `renderRouter`. T056 covers the call-up screen, T072 and T073 the details, and T066 runs E-026 through the call-up screen. One gap is left: P-30.
- **P-22 Fixed.** `choice-dialog.tsx` handles `onRequestClose` in both modes: confirmations ignore Back, and questions cancel through the same `onCancel`. The old T040 pending point is gone, and the only "Pending:" fields left are the D2 and D3 re-plans (T023, T061). Back appears in the scenarios of T045, T046, T055, T062, T064, T065, T072, T076 and T077. RF-052 and plan US5 say «Cancelar» is a separate button and not a fourth option, and T065 tests that.
- **P-23 Fixed.** The keys `notFound.message`, `grid.cell.empty`, `grid.cell.starter`, `grid.cell.sub` and `callUp.addEmpty` are in the texts table, marked "P-23 proposal". The plan uses them in `route-params.ts`, `not-found.tsx`, the grid cells and the call-up screen. The tasks that use them are T034, T035, T046, T054 and T075. The table says Fernando approves them together with the plan, so his plan approval must mention them.
- **P-24 Fixed.** E-007 now says "no subs" and "P5 and P6 are empty". T019 and T059 use exactly that grid.
- **P-25 Fixed.** D49 is recorded, and RF-081 covers more than 12 players with its own criterion. The plan has a "More than 12 players on a tablet" paragraph. T053 tests 13 players at both tablet sizes (572 > 530 pt in landscape), and T057 checks it on the device.
- **P-26 Fixed.** D50 is recorded. RF-082 states the exception and has a criterion for it, and US6 has criterion 5. In the plan's US6 design, the details are form fields, `updateDetails` takes an input without the format, and the picker acts through the session's `changeFormat` after confirmation. T072 tests "new home name, format 6 → 8 confirmed, back without «Guardar» → 8 periods and the old name". T073 repeats it in Maestro.
- **P-27 Fixed.** The old T023 is now T025 (Android) and T026 (iOS and the Security audit). The old T030 is now T033 (navigation and list) and T034 (form, routes, picker and not-found). The old T001, T019 and T037 were also split (T001–T002, T020–T021, T041–T042). Every task now looks like three hours or less. T066 (two Maestro flows plus a device check) is the largest D3 task, and the D3 re-plan can split it if needed.
- **P-28 Fixed.** The "Structure" of `docs/architecture.md` lists `plugins/`, `tests/scripts/`, `tests/plugins/`, `tests/setup/`, `tests/support/` and `e2e/`, and says they are test code that does not count in coverage. ADR-004 records it as a consequence, and the ADR becomes "Accepted" in the documentation PR.
- **P-29 Fixed.** ADR-004 now says "today the highest are `RF-088` and `E-032`, so the next spec starts at `RF-089` and `E-033`". The discarded alternative says 32 examples.

### New findings (third pass)

- **P-30 · Important.** The plan does not say how the new-match screen moves to the grid of the match it has just created (T044: "creating opens the match screen"). RF-057 and plan decision 12 define leaving the match as going back to the team or to a match list. Suppose `/teams/[teamId]/matches/new` pushes `/matches/[matchId]`, the natural `router.push`. Then Back from the grid shows the new-match form again, still holding its draft. That is neither the team nor a list. Pressing «Guardar» there would create a second match with the same call-up. T040 only drops the draft "when the screen closes without «Guardar»", and here the screen never closed.
  - **Fix:** in the plan's navigation section and in T044, state that a successful «Guardar» replaces the new-match route with the grid (`router.replace`, or `dismiss` followed by `push`, as the SDK 58 Expo Router docs advise). Back from the new match then goes to the team screen.
  - **Tests:** T044 should have a `renderRouter` scenario, "create, then Back → team screen, and the match is listed once". T048 should include that step in Maestro.

### Third pass: checks with no finding

- **Coverage:** every RF-001–RF-088 and every E-001–E-032 appears on at least one task checkbox line. Every RF and E quoted by a task exists in the spec. T001–T079 are sequential, with no gaps or repeats. The tasks state their delivery ranges (D1 T001–T023, D2 T024–T061, D3 T062–T079), and those match the plan and ADR-004.
- **Doubts:** no `[DOUBT]` is open. D1–D50 are answered and dated 2026-11-11, D48–D50 with their option labels. The change history records the P-21–P-26 changes.
- **Consistency of D48–D50, RF-052, RF-057, RF-081 and RF-082:**
  - D48 and RF-057: spec, US3 criterion 7, plan decision 12, "Leaving the match", the risk row, T046, T052, T055, T056, T066, T072 and T073 all agree.
  - D49 and RF-081: spec, US3 criterion 8, plan decision 13, the grid layout rules, T053 and T057 agree.
  - D50 and RF-082: spec RF-039 and RF-082, US6 criterion 5, plan decision 14, plan US6, T070, T072 and T073 agree.
  - RF-052 «Cancelar»: spec, the coverage table row, `common.cancel`, the plan's `choice-dialog.tsx` and US5, and T063 and T065 agree.
- **Task numbers quoted in the plan** match `tasks.md`: T001–T003, T014, T018, T020–T027, T030, T036, T037, T041–T043, T048, T052, T053, T055–T057, T060–T062, T065–T067, T073, T074, T078 and T079. The "T004" in "New dependencies" refers to phase 0, as the text says.
- **Level:** Large is still right.

### First pass details

- **P-01 · Important.** `docs/architecture.md` and `eslint.config.js` let `src/app/`, `src/ui/` and `src/data/` import only types from `src/domain/`. The plan exposes from `match-session-store.ts` only `grid` and `warnings`, so the grid components (T038, T041) would need `gridColumns`, `columnKey`, `cellKey` (to look up `GridWarnings.lightRedCells`), `cellState`, `playerCounter` and `isRuleWindowColumn`, and `format-picker.tsx` (T023) would need `FORMAT_IDS`. On the data side, T034 asks `loadGrid` to return the call-up "sorted", which needs `comparePlayers`, and turning the stored integer into `FormatId` needs `isFormatId`. All of these are domain functions, so ESLint `boundaries` would fail. The plan must define what state publishes for the interface (for example a grid view with columns, rows with counters, cell states and warning flags, and the format options), and move sorting and narrowing from `src/data/` to `src/state/`.
- **P-02 · Important.** T019 puts `src/data/test-database.ts`, a helper built on `better-sqlite3`, inside `src/data/`. It is not a `*.test.ts` file, so the boundaries rule for `data` (only `expo-sqlite` and `drizzle-orm`) rejects the import. This contradicts the plan's own line "`better-sqlite3` is only imported by tests", and the helper would also count in coverage. Move it to `tests/` (test category) or name it so that it falls under `TEST_FILES`.
- **P-03 · Important.** The nine plan questions were answered, but the answers live only in `plan.md`. Several of them are user-visible behaviour that the spec does not contain: "07" rejected (RF-016 says "one or two digits"), length limits of 40 and 500 and scores 0–999 (RF-013, RF-016, RF-025), the date shown as «11/11/2026», the format being editable in the new-match form, the save-failure message and its new key `error.saveFailed` (not in the approved Spanish texts table), undo skipping missing cells (RF-057), and the legend with «≠» and «!» (RF-065, RF-066). Constitution principle 12 says the answer is recorded in the spec, and the Planner role forbids adding scope that is not in the spec. Some tasks also add small behaviour of their own: T029 "draft discarded when leaving", T046 "tapping outside the dialog cancels it", T051 "change to the same format still asks". Record them through the Specifier (Clarifications, the affected RFs and the texts table) before approval.
- **P-04 · Important.** Principle 5 says children's names never leave the device. By default, iOS iCloud and computer backups include the app's data, and the plan leaves this to Security in T018 (question 6) while the constitution check marks principle 5 "Yes" and "Pending: none". Mark the row "Pending", and settle it before D2 approval, because D2 is the first delivery that stores names. Security should also check whether `android.allowBackup: false` still allows device-to-device transfer on Android 12 and later, which may need `dataExtractionRules`. If the decision adds native configuration, `docs/security.md` should record it.
- **P-05 · Important.** RF-082 says "Every change is saved on the device at once, without a save button". The approved Spanish texts include `common.save` «Guardar» "in forms", and the plan has team, player and match forms. The spec should say what RF-082 covers: grid marks and confirmed actions are saved at once, while forms are saved with «Guardar». It should also say what happens to a half-filled form when the app closes, because E-019 and the T022, T029 and T035 "Interruptions" scenarios depend on it.
- **P-06 · Important.** Plan and T016 compare `isRuleImpossible` with brute force "up to 5 players × 3 window periods". Three window periods means the 4-period format, where every window period needs 5 X and every player needs one rest. With 5 players or fewer, no filling can give 5 X per period and a rest to everyone, so the rule is always impossible and both sides always return `true`: the property proves nothing. Generate call-ups of at least 8 players (4 periods) and 9 to 12 players (6 and 8 periods), with most cells already filled, so that brute force runs only over a few empty cells. Cover all three formats, because the minimums of 2 are never exercised otherwise.
- **P-07 · Important.** `docs/security.md` requires every new dependency to be maintained. `babel-plugin-inline-import` was last released in 2018, which the plan itself records. Either take the plan's own no-dependency fallback (a script that turns the generated `.sql` files into TypeScript modules), or record an explicit exception that Fernando approves.
- **P-08 · Important.** With `coverageAnalysis: "perTest"`, Stryker reruns, for every covering mutant, the fast-check properties (5 × 1,000 runs, one with a brute-force oracle) and the 1,000-call budget test of T012. Mutation testing also runs in D2 and D3, because the domain changes there, and the CI job has `timeout-minutes: 30`. The risk table does not cover this. The 2-second budget test is also timing-sensitive under coverage instrumentation. Plan a mitigation, for example fewer runs under Stryker through an environment variable, keeping the budget test out of mutation runs, or a separate timeout.
- **P-09 · Minor.** "Pending: none … they are decisions now" contradicts the rest of the plan and tasks. Constitution rows 5 and 12 still say "pending question" ("a proposal, not a decision"), the signatures carry "(pending question 1)", and the "Pending:" fields of T003, T018, T020, T026, T029, T030, T033, T035, T036 and T041 still point to "pending question N". Reword them to "decision N".
- **P-10 · Minor.** E-007 is fully determined, and E-003, E-004 and E-006 hold whatever the rest of the grid is. E-001, E-002, E-005 and E-008–E-010 do not fix the call-up or the other players' marks, so whether the rule-impossible warning (RF-067) and the incomplete marks appear depends on how the test fills the grid. E-003 and E-004 now list the general warning and E-005 does not, so readers may assume it is absent. A consequence worth telling Fernando: a call-up below the minimum always makes the rule impossible (8 players in 6 periods can give at most 24 of the 25 X), and so do 13 players in 6 periods (26 played needed, 25 X available). E-015 therefore also shows the general warning. The spec should say that each example asserts only the warnings it names, or give full grids.
- **P-11 · Minor.** These tasks look longer than three hours: T016 (five properties, the oracle and the 18-row examples table), T019 (schema, generated migration, database opening, test driver, start-up state and splash), T030 (screen plus four components), T031 (three routes plus `choice-dialog.tsx`) and T040 (two flows on two platforms plus a device check on three devices in both orientations). Split them. D2 and D3 are re-planned anyway, but T016 is in D1.
- **P-12 · Minor.** T018 installs every D2 package, but T022 says "install `zustand`". T029 adds call-up actions to `match-session-store.ts` before T035 creates that store. T045's `openCellMenu` and T051's `src/state/matches-store.ts` are not in the plan's state design. T026 says the quick home/away option is a domain function, but `match-input.ts` has no signature for it.
- **P-13 · Minor.** RF-001 lists US2 among its stories, but the US2 requirements list does not include RF-001. RF-074 shows the format and the category, which go beyond the Q17 answer ("date, time, home, away, score and team"). The Q20 row still says "(see Spanish texts, pending approval)", while that section is approved.
- **P-14 · Minor.** The glossary maps Player, Team, Match, CallUp, Format, Period, Overtime, RuleWindow and Warning to code names. The plan uses `SquadPlayer`, `ShirtNumber`, `FormatId` and `FormatConfig`, `GridWarnings` and `Column` kinds instead, and does not define `Player`, `Team`, `Match`, `RuleWindow` or `Warning`. Align the names, or add the new ones to the T002 glossary table (principle 17, rule 12).
- **P-15 · Minor.** In ADR-004: the documentation branch `001-planificador-v1-spec` fits neither the current rule (`001-planificador-v1`) nor the new one (`NNN-name-dN`). No task sets the spec to "In progress" when D1 starts. D1 is described as "only `src/domain/` plus the traceability script and its documentation", but T002 also edits the glossary in `docs/architecture.md`. The consequence "the Specifier must look up the highest `RF` and `E`" is not among T001's changes to `specifier.md`.
- **P-16 · Minor.** The traceability script counts any YAML name under `e2e/`, but Maestro does not run in CI. Requirements whose only realistic test is a manual Maestro flow or a device check (RF-011 offline, RF-076 and RF-080–RF-081 on devices) pass the machine check without being executed by a machine. Accept this explicitly, or name the Jest tests that carry those IDs (for example `grid-layout.ts` for RF-078–RF-081).
- **P-17 · Minor.** In D2, a tap on an empty cell of a full rule-window period, or on an X in a period with a sub, does nothing until D3. It is stated in "Deliveries", but the principle 1 row of the constitution check says "Yes" without mentioning it, and D2's checkpoint is a real match.
- **P-18 · Minor.** Undo entries are keyed by `PlayerId`. A player removed from the call-up and added again (T028 "add her again → empty row") gets a new call-up entry with the same `PlayerId`, so an older undo entry could restore marks onto the new row, which decision 7 does not contemplate. Add the scenario to T033 or T036.
- **P-19 · Minor.** RF-081 needs 12 rows without vertical scroll on a tablet in landscape (768 pt high). The grid shares that height with the header row, the general warning, the call-up banner, the legend and the undo and overtime buttons. T037 should include them in the height calculation.
- **P-20 · Minor.** The property "`evaluateWarnings` … white on an empty, complete and valid grid" contradicts itself: an empty grid shows incomplete marks in the window. Say "a complete grid that meets every rule".

### First pass: checks with no finding

- **Coverage:** every RF-001–RF-082 and E-001–E-019 is in at least one task line; every task ID points to an existing RF and E; T001–T059 are sequential; no `[DOUBT]` is open; the level, Large, is right.
- **Source coverage:** every item of `source-en.md` maps to an RF or to Out of scope. Apart from P-03 and P-13, every addition is backed by Q1–Q20 or D36.
- **Examples checked by hand** against RF-062, RF-063 and RF-067:
  - E-003 (one possible rest: red, P5 light red, U < L, impossible);
  - E-004 (window complete, Pedro L = 1 with no X missing: impossible, red by RF-064);
  - E-006 (one X missing, two players with L = 1: impossible);
  - E-007 (ten players with L = 0 and U = 1, five X missing in P5: possible, no light red because three possible rests is more than two).

  E-001, E-002 and E-008–E-010 also match RF-062 with "at or below".

- **RF-067 algorithm:** the bounded-flow reduction in the plan is sound. Its parts are source → player [L, U], player → period with capacity 1 on empty cells, period → sink [d, d], the return edge, a super-source and super-sink, and early rejection when U < L. "Player in red implies rule impossible" holds under this definition, as RF-067 requires.
- **Deliveries:** D1 contains only `src/domain/`, the traceability script and its documentation (see P-15). D2 and D3 split cleanly by story. Each delivery's PR stays green with the "ticked tasks only" rule.
- **Dependencies:** each one is listed with its reason, its alternative, its licence and its security review (see P-07).

## Verification (phase 7)

### D1 (T001–T022 and the Codex follow-ups)

- Date and commit: 2026-11-12, `266651d` (branch `claude/delivery-d1-planificador-108011`).
- Result: `npm run verify` green on the machine and on GitHub Actions (PR 4) ("All checks passed"): types, lint, formatting, no focused or skipped tests, Jest with coverage (domain above 99 %), traceability, Expo Doctor, Stryker above the 80 % break threshold (about 94 % on the last measured run, 2026-11-11), osv-scanner (only the dev-only advisories approved on 2026-11-10), gitleaks and semgrep.
- **Mutation run time (T023):** locally, the whole `verify` with mutation testing took 2 min 12 s at T014 and 5 min 10 s at the last run (266651d), on about 8 cores. On GitHub Actions it is much longer, see below.
- **On GitHub Actions (run 43177620495, 2026-11-12):** the `verify` job took 25 min 5 s; Stryker alone took 22 min 32 s (685 mutants, 2 test-runner processes), final mutation score **93.89 %** (380 killed, 35 timed out, 27 survived, 243 compile errors). This is **above the 20 minutes** that `plan.md` sets for CI: recorded in "Deviations" of `plan.md`; resolved with Stryker incremental mode on CI (cached file), approved by Fernando on 2026-11-12. Local check: first run 5 min 13 s, second run 39 s (648 of 685 results reused), same score.

```text
[1m▶ Static analysis[0m
✔ All checks passed
```

## Codex review (phase 8)

Full file: [codex-review.md](codex-review.md)

| #   | Finding | File | Severity | Status |
| --- | ------- | ---- | -------- | ------ |

## D1 · Codex review

Run: `scripts/review.sh specs/001-planificador-v1` at commit `9f243e3` (branch `claude/delivery-d1-planificador-108011` against `main`), 2026-11-12 00:09. Full output: [codex-review.md](codex-review.md).

| #     | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | File                                                                                                                 | Severity (Codex) | Classification                                                                 | Status            |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------ | ----------------- |
| D1-01 | The planned `addToCallUp(grid, entry)` (new empty row, order kept, RF-042) is not implemented in `src/domain/`. The test builds the re-added row by hand (`[newEntry, ...removed.callUp]`), so it passes without the operation and cannot detect a wrong insertion order (RF-032, RF-042). Fix: implement the function, keeping marks and inserting in `comparePlayers` order; cover insertion between rows, equal shirt numbers, re-addition and a thirteenth player through the sequence and property tests. | `src/domain/call-up.remove.sequences.test.ts:76`; missing function expected at `src/domain/call-up.ts` (plan.md:376) | Important        | Important (Codex). Fixed in D1 by commit `b5e31b3`, checked in the second pass | Fixed (`b5e31b3`) |

Codex found no BLOCKING or MINOR findings. Its category results: RF/E implementation and scope (only D1-01; D2/D3 deferred), constitution, layers, conventions and glossary (no findings), test integrity (none deleted, skipped or weakened), security (no findings), explanation accuracy (no contradictions), simplicity (no findings).

Codex's checks: TypeScript, ESLint, formatting, traceability and diff whitespace passed; 943 domain cases passed through an in-memory runner. Standard Jest was blocked by cache writes in the read-only sandbox, so coverage, mutation testing and full verification were not confirmed by Codex.

### D1 · Out of delivery

None. Codex reported no finding about D2 or D3 requirements (screens, database, i18n texts, device-only IDs).

### D1 · Second pass

Run: `scripts/review.sh specs/001-planificador-v1` at commit `2197861` (branch `claude/delivery-d1-planificador-108011` against `main`), 2026-11-12 00:25. Full output: [codex-review.md](codex-review.md). Codex reported no BLOCKING finding, and no finding about D2 or D3.

| #     | Finding                                                                                                                                                                                                                                                                                                           | File                                                 | Severity (Codex) | Classification                                             | Status               |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ---------------- | ---------------------------------------------------------- | -------------------- |
| S2-01 | The performance test never reaches maximum flow. Players 1 and 2 of the fixture have invalid bounds (`min: 0, max: -1`), so all 500 timed calls return before the residual graph is built. A slowdown in the solver would not be detected. Fix: also time a sparse, feasible window that needs flow augmentation. | `src/domain/warnings.budget.test.ts:108`             | Important        | Non-blocking (Codex did not mark it blocking). Fixed in D1 | Fixed (266651d)      |
| S2-02 | `MAX_STARTERS = 5` in `undo.ts` repeats the starter limit of `format.ts`. Fix: import and use `MAX_STARTERS_PER_PERIOD`. This contradicts `summary.md` line 29 ("no function repeats them").                                                                                                                      | `src/domain/undo.ts:12`                              | Minor            | Non-blocking. Fixed in D1                                  | Fixed (266651d)      |
| S2-03 | This review said D1-01 was still "Open", and that `summary.md` did not exist. Both were stale. D1-01 is fixed and `summary.md` exists.                                                                                                                                                                            | `specs/001-planificador-v1/review.md:214` and `:226` | Minor            | Non-blocking (documentation)                               | Fixed in this review |

**Out of delivery (D2/D3):** none.

**Explanations in `summary.md`.** Codex judged them against the diff and found two mismatches, both Minor:

- `summary.md:29` says "Rule numbers live in `FORMAT_RULES` only ... no function repeats them". `src/domain/undo.ts:12` repeats the starter limit (S2-02).
- The stale "summary.md does not exist" note in this file is not a mismatch in `summary.md` itself; it is S2-03.

Codex found no other mismatch in the explanations.

**Validation limits.** Codex could not run standard Jest, because its sandbox is read-only for cache writes. Coverage, mutation testing and the full `scripts/verify.sh` were therefore not confirmed by Codex. The Verification section of this file is still a placeholder.

**Decisions (2026-11-12).** S2-01 and S2-02 were fixed in D1 (commit `266651d`), not accepted as pending. The full `scripts/verify.sh` output is recorded in the Verification section above and was confirmed on GitHub Actions.

### D1 · Notes for the orchestrator

- `summary.md` exists (commit `2197861`) and the Verification section is filled in.

## Security (phase 8)

| #      | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Severity       | Status                                                                                       |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | -------------------------------------------------------------------------------------------- |
| SEC-01 | Stryker incremental cache, audited at commit `2982d24` (`.github/workflows/verify.yml`, `scripts/verify.sh`). Cache poisoning from a pull request (branch or fork) into `main`: not possible. A `pull_request` run saves its cache under its own ref (`refs/pull/N/merge`), which no other ref can restore. `main` only restores caches created on `main`. Pull requests can read `main`'s cache, never the other way round. `main` also runs with `--force`, so even a bad file would be ignored there and rebuilt. No `pull_request_target` or `workflow_run` is used, which would break this isolation.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | None (checked) | No action                                                                                    |
| SEC-02 | The incremental file is trusted for the mutants it covers, and on a pull request a stale result can hide a regression. Stryker decides whether to reuse a result by comparing the mutated source file and the test files. It does not see changes in files they depend on but that are neither: `tests/support/`, `jest.stryker.config.js`, `stryker.config.json`, `package-lock.json` (Jest, TypeScript or Stryker upgrades). A mutant that was Killed stays Killed even if a changed helper weakened the tests, so a pull request can pass while a mutant would now survive. The full run on `main` (`STRYKER_FORCE=1`) catches it, but only after the merge. A poisoned file, which only the author of that same pull request can create, has the same effect, and that author can already edit the code and the workflow. The file is plain JSON read by Stryker: it executes nothing. It holds source snippets and test names of a public repository, no secrets. Fix: put a hash of those inputs in the cache key, for example `key: stryker-${{ runner.os }}-${{ hashFiles('tests/support/**', 'jest*.config.js', 'stryker.config.json', 'package-lock.json') }}-${{ github.sha }}` and the same prefix without the SHA in `restore-keys`, so a change in any of them starts from a full run. | Minor          | Fixed in D1 (cache key hashes the inputs Stryker does not track)                             |
| SEC-03 | Pinning. `actions/cache/restore@v6` and `actions/cache/save@v6` use the major tag, like `actions/checkout@v7` and `actions/setup-node@v7`: consistent with the workflow, and all three are published by GitHub (`actions/*`), so the risk is low. The tag exists (`v6`, latest release `v6.1.0`, tag commit `55cc8345863c7cc4c66a329aec7e433d2d1c52a9`). It still does not meet `docs/security.md` ("pinned versions of actions"): a major tag is mutable. There is also no `.github/dependabot.yml` to keep SHAs updated. Fix: pin the four `actions/*` to the full commit SHA with the version in a comment, and add Dependabot for the `github-actions` ecosystem. Not caused by this commit, so it can be done once for the whole workflow.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Minor          | Fixed before D2 (the four `actions/*` pinned to a full SHA, Dependabot for `github-actions`) |
| SEC-04 | Permissions: `permissions: contents: read` is enough. The cache actions talk to the cache service with the runner's own runtime token, not with `GITHUB_TOKEN`, so they need no `actions: write` (only deleting caches through the API does). On a pull request from a fork the token is read-only and the cache still works, in the scope of that pull request. Nothing to change. Do not widen the permissions.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | None (checked) | No action                                                                                    |
| SEC-05 | Script injection: none. `STRYKER_FORCE` is built from `github.ref` in a comparison and receives only the literal `1` or `0`; the key uses `runner.os` and `github.sha`, which an attacker does not control; no `${{ }}` expression is inside a `run:` script. In `verify.sh` the variables are only compared with `"1"`, and the array expansion is quoted (`${stryker_args[@]+"${stryker_args[@]}"}`, safe with `set -u`). `github.ref` is never `refs/heads/main` on a `pull_request` event, so the forced run applies only to the push to `main`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | None (checked) | No action                                                                                    |
| SEC-06 | `if: always()` on the save step is safe: it can only write `reports/stryker-incremental.json` under the key of the current commit, in the scope of the current ref, and a failed or missing file only gives a warning ("Path Validation Error"), not a job failure. Two points of hygiene, not security: (a) `always()` also runs when the run is cancelled (the concurrency group cancels older runs), and when `verify.sh` fails before Stryker it saves again the same file it restored under a new key, one entry per commit; (b) the caches are removed after 7 days without use or when the 10 GB of the repository are full, so a quiet week, or a fork pull request filling the cache (it can edit the workflow), leaves the next run without a cache: a full run of about 25 min against `timeout-minutes: 30` (measured 25 min 5 s on run 43177620495). Fix: use `if: ${{ !cancelled() }}` and raise `timeout-minutes` to 40 so a cache miss does not fail the job.                                                                                                                                                                                                                                                                                                                        | Minor          | Fixed in D1 (`!cancelled()`, timeout 40 min)                                                 |

## Verdict

- [x] No open blocking finding
- [x] Important findings fixed or accepted as pending by the developer

## D2 consistency analysis (2026-11-12)

Phase 4 pass for delivery D2 (T024–T061), after the Planner's revision in commit `ae9fdaa`. Scope: `spec.md` ↔ `plan.md` ↔ `tasks.md`, US1–US4 only. Read: `spec.md` (stories, RF-001–RF-088, E-001–E-032, Spanish texts), `plan.md` (whole D2 design, dependencies, risks, deviations), `tasks.md` T024–T079, `scripts/verify.sh`, `scripts/check-traceability.mjs`, `eslint.config.js`, `.github/workflows/verify.yml`, `app.json`, `tsconfig.json`. Nothing was run (this reviewer has no shell): Prettier, `tsc` and the regex were checked by reading. Findings are numbered D2-A-NN. Line numbers are those of the files at `ae9fdaa`.

### Findings

| #       | Severity  | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Where                                                                                |
| ------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| D2-A-01 | Blocking  | Open `[DOUBT]` in the plan documents, and a real product gap: D2 has no way to reopen a saved match. A coach who goes Back from the grid, or whose app closes, can never get to that grid again, although E-019 ("the match has the same marks"), US3 criterion 7 and the US3 checkpoint ("closes the app and finds everything as it was") assume one can. The gate of phase 4 cannot pass with open doubts. See the recommendation in "Planner's open doubts" (A, in a carved-out form).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `tasks.md:754`, `:762`, `:770`; `plan.md:39`                                         |
| D2-A-02 | Important | The type that every repository, the test helper and `database.ts` share ("Drizzle's common synchronous SQLite type") is never named, and no task creates it. T028 needs it before T029 and T031 exist. `better-sqlite3` and `expo-sqlite` return different `RunResult` types, so a type common to both needs generics chosen on purpose (the plan's own risk, `plan.md:789`). Name the file (for example `src/data/database-types.ts`) and the exact type, give it to T027 or T028, and add "`tsc` passes with both drivers" to its "Done when". Without it the Implementer of T028 has to invent it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `tasks.md:397`, `:411`, `:440`; `plan.md:540`, `:554`                                |
| D2-A-03 | Important | `useMyTeamAs("home" \| "away")` starts with `use`. `eslint-config-expo` includes `react-hooks/rules-of-hooks`; a component that destructures it from the draft store and calls it inside an `onPress` handler gets "React Hook is called in a callback" and the repository forbids `eslint-disable`. (`draft.useMyTeamAs(...)` with a lowercase object is not flagged, but destructuring is the normal Zustand style.) Rename in the plan, T040 and T043, for example `setMyTeamAs` (and update `review.md:57` mention only if it matters; older sections stay as they are).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `tasks.md:555`, `:594`; `plan.md:567`                                                |
| D2-A-04 | Important | T041 "Done when" does not say that `openMatch` builds the grid with the saved **marks** and the **overtime count** (`MarkRecord` to `Cell`, `overtime_count` to overtime columns). T052 (E-019: a new store on the same database shows the same marks and overtime) depends on it, and T041's own scenario only reloads the call-up. This is the D1-01 pattern again (the plan implies it, the task does not say it). Add it to T041 (or name T050 as its owner).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `tasks.md:568`, `:575`, `:715`                                                       |
| D2-A-05 | Important | Maestro flows: `plan.md:744` says the IDs a flow covers go in its `name`, because `check-traceability.mjs` reads every non-`#` text of `*.yaml` (`scripts/check-traceability.mjs:57`). None of T036, T048, T056, T060 says so in "Done when". Either state it in each task, or drop the sentence from the plan. Note the side effect: any ID written in a flow's text counts as tested, so a flow header can hide a missing Jest test; keep the Jest titles as the real evidence for IDs that have one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `tasks.md:503-507`, `:657-661`, `:758-762`, `:800-804`; `plan.md:744`                |
| D2-A-06 | Important | Likely over 3 hours (the limit in `tasks.md:7`): **T034** (two routes, team form, format picker, input limits, save banner, not-found, 8 text keys, and an E-029 interruption test), **T043** (match form, two platform pickers with research of `@expo/ui` in SDK 58, score fields, 12 text keys), **T054** (four grid components, 6 keys, layout hooks, rotation), **T055** (match screen, toolbar, banners, three test files with `renderRouter`, the Undo history across routes). Borderline: T024 (six packages, a script and its test, Security review, dev build on two platforms, a possible `osv-scanner` exception), T027 (five tables, generated SQL, bundle script, migrator shape check) and T040 (a draft store with about twelve actions). Suggest splitting T034 (new-team form / edit route and not-found), T043 (form without pickers / pickers) and T055 (screen and toolbar / Undo across child routes).                                                                                                                                                                                                                                                                                                                                                                      | `tasks.md:335`, `:383`, `:478`, `:554`, `:593`, `:733`, `:746`                       |
| D2-A-07 | Important | The 250-line rule is not enforced for `tests/**`. `eslint.config.js` applies `max-lines` only to `src/**/*.{ts,tsx}` (lines 109–144) and `max-lines-per-function` is off for tests (lines 193–198); `docs/architecture.md` ("Conventions") says "250 lines per file" without exempting tests (only the 60-line function limit says "not applied to tests"), and the project rule is 250 lines also in tests. Today `tests/scripts/check-traceability.test.ts` has 486 lines, `tests/support/grid-arbitraries.ts` 394, `action-interpreter.ts` 341 and `feasibility-oracle.ts` 333. D2 adds more files under `tests/` (screen tests in `tests/app/`, `test-database.ts`, plugin and script tests). `tasks.md:328` admits the gap and relies on splitting by task. No ADR is needed: the rule already exists in the architecture, and a stricter ESLint scope only enforces it. A task is needed: add `tests/**`, `scripts/` and `plugins/` to the `max-lines` block, and split the four files above (or agree with Fernando a documented exemption for `tests/support/` generators). T024 already touches `eslint.config.js`; but the four oversized files make this a task of its own, best placed before the first big screen tests (T033). Until then, this review reports it against the rule. | `eslint.config.js:109-144`, `:193-198`; `docs/architecture.md:82-87`; `tasks.md:328` |
| D2-A-08 | Important | T035 limits the player number to two characters, but `input-limits.ts` (T034) is defined as holding "40, 500 and 3 digits". The two-character limit has no constant (E-022 and RF-016 need it). Add `NUMBER_MAX_LENGTH = 2` to T034's "Done when". Same family as D1-01.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `tasks.md:479`, `:492`; `plan.md:521`                                                |
| D2-A-09 | Minor     | Test-id gaps: no D2 task lists RF-002, RF-003, RF-004, RF-007, RF-008, RF-009 (US3/US4) or E-010; they are proven by the D1 domain tests (T003, T006, T010–T013), and the screens prove the displays (RF-062–RF-067). Acceptable as is. If Fernando wants the story-level coverage visible, add RF-002–RF-004 to T059 and E-010 (as a `MatchView` fixture, like E-002) to T059. RF-054 has no D2 task either; D1 T008, T009 and T021 prove it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `tasks.md:774-804`                                                                   |
| D2-A-10 | Minor     | `typedRoutes: true` in `app.json` and `.expo/types/**` in `tsconfig.json` (gitignored). T033 links to `/teams/new` and `/teams/[teamId]` before T034 and T035 create those routes: once the dev server has generated the types locally, `tsc` fails on the literal href; on CI the types do not exist and it passes. Say in T033 how the links are written (for example `Href` cast through a constant, or create the two empty routes in T033). Likewise `Stack.Screen name=...` for routes that do not exist yet warns in the dev build; each task should declare the options of its own routes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `app.json:40`; `tsconfig.json:14`; `tasks.md:465-466`                                |
| D2-A-11 | Minor     | `match-view.ts` is filled by four tasks (T041, T042, T050, T058): rows, `playersToAdd`, columns, cells, counters, colours, legend. It will pass 250 lines; the plan says "if it nears 250, move columns and cells". Plan the split now (`match-view-grid.ts`, `match-view-warnings.ts`) so that T050 and T058 create the files instead of moving code later.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `tasks.md:568`, `:682`, `:776`; `plan.md:596`                                        |
| D2-A-12 | Minor     | `plan.md:800` still lists "Maestro (T056, T066)" for the E-026 risk; after the move, T056 no longer covers E-026 (T066 does). Change to "(T066)" and keep T056 for the D2 counterpart. `tasks.md:9` and the D2 header are consistent with the new numbers.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `plan.md:800`                                                                        |
| D2-A-13 | Minor     | `app-stores.ts` is created "first version" in T029 but only gets content in T032 (the squad store). An empty module is pointless and may trip `no-unused`-style checks; create it in T032, or say what T029 puts in it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `tasks.md:410`, `:452`                                                               |
| D2-A-14 | Minor     | Texts the screens need that have no key in the spec: the Stack header titles of the team, edit team, match (grid), edit and call-up screens. The tasks list the keys they use, but not what the headers say. Either reuse existing keys on purpose (`callUp.title`, `common.edit`, `teams.new`, `players.new`) and write it in the tasks, or add keys to the spec table before T033. Otherwise the Implementer invents Spanish text (rule 6).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `tasks.md:465`, `:478`, `:632`, `:746`                                               |
| D2-A-15 | Minor     | Architecture stack table lists neither `better-sqlite3` (test tooling, T024) nor `@expo/ui` (pickers, T043; installed in phase 0) nor `expo-splash-screen`; `docs/` mentions none of them. The plan decides no ADR is needed (`plan.md:873`) and records the reasons in its table, which satisfies rule 10. For rule 11 consistency, add one row or a sentence in the Tests row of `docs/architecture.md` in T024 and T043, with Fernando's approval. The plan's table also cites ADR-001 for the `better-sqlite3` driver (`plan.md:764`), but ADR-001 does not mention it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `docs/architecture.md:5-18`; `plan.md:764`, `:873`                                   |
| D2-A-16 | Minor     | The known D2 limit (a tap on an empty cell of a full rule-window period, and on an X in a period with a sub, does nothing yet) is written in `plan.md:64` and `:90` but not in `tasks.md` (US3 checkpoint, T055, T061). A reader of the tasks alone could take it as a bug against constitution principle 1. Add one sentence to the US3 checkpoint and to T061.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `tasks.md:770`, `:810`; `plan.md:64`, `:90`                                          |
| D2-A-17 | Minor     | T053: "each with `it.each` tables under one literal title carrying their RF IDs" is ambiguous when a file has several tables; each `it.each` needs its own literal title (two tables with the same title are confusing in Jest output). Say "one literal title per table".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `tasks.md:720`                                                                       |

### 1. IDs: coverage and consistency

- **Every RF and E of US1–US4 appears in a D2 task, with the exceptions in D2-A-09** (all of them are covered by the D1 domain tasks). US1 (RF-001, 011–014, 016, 017, 069, 073, 082, 085, 088), US2 (RF-001, 005, 010–012, 025–027, 030–037, 068, 082–085) and US3 (RF-042–044, 049, 055–059, 070, 071, 076–081, 086) are all listed in T025–T057. US4 is covered by T058–T060, with RF-002–RF-004, RF-007–RF-009 left to D1.
- **No task lists an ID that the spec does not define.** Highest IDs used: RF-088 and E-032.
- **The moved IDs are consistent.** E-026: moved from T052 (D2 header has no E-026, `tasks.md:706`) to T062 (`:817`, `:825`) and T066 (`:869`, `:871`); `plan.md` Deviations (`:888`), the "Leaving the match" tests (`:651`) and the constitution text agree. E-027: T058 and T059 keep it as a state and component example with `MatchView` fixtures (valid, and the traceability script reads it from their titles); only the Maestro journey moved to T066 (`:872`) and T060 says so (`:802`). Only stale mention: D2-A-12.
- The older D1 tasks still tick E-026 and E-027 (T019, T013), which is correct: they are domain tests.

### 2. "Done when" against the plan (lesson D1-01)

Cross-checked every file, function, type, component, action and text key. Matches: T030, T032 (`SaveResult`, `route-params.ts`, `format-options.ts`), T037, T038 (`loadGridRecords` moved), T039, T040 (every draft action), T042 (both `addToCallUp`: repository and domain), T045 (two closing modes), T046, T047, T049, T050, T051, T052, T058, T059. The text keys of every task exist in the spec table (`spec.md:495-585`), including the P-23 keys. Gaps: D2-A-02, D2-A-04, D2-A-08, D2-A-13, D2-A-14. Also: T024 lists `eslint.config.js` in its files, but its "Done when" does not state the change (ignore `src/data/migrations/`); `.prettierignore` does not exist today and T024 creates it (Prettier already reads `.gitignore`).

### 3. Test titles and traceability

`check-traceability.mjs` reads the literal first argument of `it`/`test` (and `it.each(...)(...)` with at most one level of nested parentheses in the first call), comments stripped, and all non-`#` text of `*.yaml` (`scripts/check-traceability.mjs:47-61`). Rule 2 of the D2 section (`tasks.md:327`) matches that exactly, including "tagged-template tables are not read". Checked against the tasks: T030, T037, T053 and T058 follow it; no task asks for IDs in `describe`, `%s` or rows. Only open points: D2-A-05 (Maestro `name`) and D2-A-17. Also check the helper `it.each(CASES)` is not written as `it.each(CASES.map(...))` (two nested levels are silently missed); rule 2 says so.

### 4. T024: the focused-test check

Pattern (`tasks.md:340`): `^[[:space:]]*((it|test|describe)(\.[A-Za-z]+)*\.(only|skip)|x(it|test|describe)|f(it|test|describe))(\.[A-Za-z]+)*[[:space:]]*[(`]`. Read against `scripts/verify.sh:46-47`, mentally tested:

| Input (at the start of a line)                  | Result   | Right?                                                      |
| ----------------------------------------------- | -------- | ----------------------------------------------------------- |
| `it("RF-079: 4 and 6 periods fit at 375 pt", …` | no match | yes: `f(it…)` needs the line to begin with `fit`            |
| a title alone on its own line, `"… fit …",`     | no match | yes: the line begins with a quote                           |
| `it.only(`                                      | match    | yes                                                         |
| `fit(`, `fdescribe(`, `ftest(`, `xit(`          | match    | yes                                                         |
| `describe.skip.each(`                           | match    | yes (`.skip` found after backtracking, `.each` by the tail) |
| `it.only.each(TABLE)(`, `test.concurrent.only(` | match    | yes                                                         |
| `it.each([...])("...")`, `it.each(TABLE)(`      | no match | yes: not focused                                            |
| `// it.only(`, `const fit =`, ` * it.only(`     | no match | yes                                                         |

No false positive or negative on the five cases requested. Remaining weaknesses, all small:

- **False negative, not at the start of a line:** `const d = process.env.CI ? describe : describe.skip;` and `if (x) it.only(...)`. The old pattern caught them. Prettier keeps normal test calls on their own line, so this only matters for conditional-skip idioms. Minor: add `describe\.skip|it\.skip|test\.skip|\.only\b` as a second, line-anywhere pattern restricted to `\.(only|skip)\b` outside quotes, or accept and document.
- **False negative with generics:** `it.only<Foo>(`: the next character must be `(` or a backtick. Rare.
- **False positive:** a helper called `fit(` at the start of a line, for example inside a multi-line `expect(\n  fit(375, 6),\n)` in the T053 tests. Plausible, because the layout file is about "fit". Avoid by naming the helper differently, and say so in T053.
- **Exit codes:** `grep` exits 2 on a missing directory; `if grep …; then` treats that as "no match", so a typo in an argument passes silently. The old script had the same `2>/dev/null`. Make the script exit 2 itself when an argument is not a directory (the T024 scenario "an empty folder → exit 0" stays true).
- **Consistency with `verify.sh` and the tests:** the same `src tests` default, the same message and `*.test.ts(x)` globs: consistent. The script needs the executable bit (`git update-index --chmod=+x`) and should `cd` to the repository root when no argument is given, as `verify.sh` does. The test must follow `tests/scripts/check-traceability.test.ts` (`spawnSync`, fixtures in a temporary folder created at run time, `IT` placeholder idea): T024's rule "quoted strings, never a template literal whose lines start with a call" is the same precaution, and it also protects the new check from flagging its own test. BSD (macOS) and GNU grep both accept this ERE; `[(`]` is fine inside single quotes.

### 5. Order, dependencies, size

- **Order is sound.** T027 creates `drizzle.config.ts` (moved from T024) with the schema, so `drizzle-kit check` in `verify.sh:58-60` never runs without one. T038 creates `loadGridRecords` for T041; T049 adds the writes. T029 (database getter, `jest.mock` helper) comes after T028 (`test-database.ts`). T033 links to routes created in T034/T035: fine at run time (see D2-A-10 for types). T040 uses `callUpEntryFor`, `initialCallUp`, `newMatchDefaults` (T037) and `createMatch` (T038). T042 uses T039. T044 uses T040 and T045 is before T046. T058 builds on T050.
- **Only forward reference found:** D2-A-02 (the shared database type). `app-stores.ts`: D2-A-13.
- **Size:** D2-A-06 (time), D2-A-07 (250 lines in `tests/`), D2-A-11 (`match-view.ts`). Every other file named in the tasks is planned under 250 lines, with splits.
- Local mutation testing (`verify.sh:66`) runs from T030 on, because the branch differs from `main` in `src/domain/` (`domain_changed`): see doubt 2.

### 6. Dependencies, layers and the constitution

- **Rule 10:** every new package has a reason, an alternative, a licence and a Security review column (`plan.md:761-771`); `better-sqlite3` and `@types/better-sqlite3` are development only, imported only from `tests/support/test-database.ts`; the Babel plugin was dropped. `@expo/ui`, `expo-splash-screen` and gesture-handler are already installed. The `osv-scanner` exception path for `drizzle-kit` needs Fernando's approval (good). Gap: D2-A-15 (stack table).
- **Layers, from the planned files:** `src/state/` imports domain and data, never `react-native` (zustand only; the clock is passed in); `src/ui/` imports state, i18n and domain types only (`grid-layout.ts` computes sizes, not rules; `choice-dialog.tsx` uses React Native `Modal`, allowed in `ui`); `src/app/` imports no data or database (`_layout.tsx` calls `initializeDatabase()` from state); `src/data/` imports only `expo-sqlite`, `drizzle-orm` and domain types (the migration `bundle.ts` is generated and ignored by lint). Tests may import everything (`eslint.config.js:58-68`), so `better-sqlite3` in `tests/support/` passes. No violation found. One reminder for T031: the common database type must be importable by `src/state/` (state may import data) without `react-native`.
- **Constitution 1–5:** (1) the 5-X limit is the only refusal, call-up and rule warnings never disable «Guardar» (T044), and the D2 gap is stated in the plan (D2-A-16); (2) marks are only deleted after a confirmation that closes only with its buttons (T045, T046, T055), `pruneHistory` never writes marks; (3) no network call, ESLint forbids it, `RF-011` is checked in T079; (4) every action saves before it publishes, with a failure path (T049, T051, T052, E-025), forms use «Guardar»; (5) no `console` in `src/`, the data never reaches a log, `allowBackup: false`, plus the config plugin for Android and iOS in T025 and T026 with a Security audit. All covered.

### 7. The Planner's open doubts

1. **Reopening a saved match in D2. Recommendation: A, in a carved-out form.** Reasons: the spec asks for it (E-019 says the match "has the same marks", US3 criterion 7 speaks about going back "to the team or to a match list" and opening it again, the US3 checkpoint says Fernando "finds everything as it was"); the plan's own navigation already assumes the grid is pushed "from the team screen or a match list" (`plan.md:648`); and D2's goal is a match Fernando can plan on a real device (`plan.md:11`, `:90`). Without a list, one Back press after «Guardar» loses the match for good, which Fernando would see as a data-loss bug even though the rows are in SQLite. B (deep link) only helps Maestro, hides the gap from users and does not let the coach recover a match; it would also leave E-019 and RF-057 unproven in the app. How to do A without breaking the traceability rule (a task is ticked only when all its IDs have tests): do **not** split T067–T071 across deliveries. Add new D2 tasks with their own IDs (renumbering the later ones as in the 2026-11-11 renumbering, or inserting before T055), each with only the IDs it delivers: (a) domain `compareMatches` (T067 moved whole: RF-074 and RF-075 are both proven by its tests; RF-074's list of every match remains a D3 UI task), (b) data `listTeamMatches` and `MatchListRecord`, (c) the team list of `matches-store.ts` (with `displayDate` and `displayTime`, E-023), (d) the matches section of the team screen with a `router.push` to `/matches/[matchId]` (`team.matches`, `matches.empty`). Then update T044 (`:613`), T048 (`:660`), T055 and T056 (remove the `[DOUBT]`s, reopen through the list instead of `openLink`), the US3 checkpoint and T071/T073 (they keep RF-074 and the all-matches list). This adds about four small tasks to D2 and no spec change; it is a plan deviation for Fernando to approve, and ADR-004's delivery table (US1–US4 for D2) needs a one-line note.
2. **Local Stryker time per task.** From T030 on every `verify.sh` runs the full mutation run (about 5 min 10 s, `review.md:198`), for about 30 tasks, most of which do not touch `src/domain/`. Recommendation: use the incremental mode locally too, already supported by `STRYKER_INCREMENTAL=1` (no script change; the second run took 39 s), and run the full local run (`STRYKER_FORCE=1`) in T030, T037 and T061, and whenever `tests/support/`, `jest*.config.js` or `stryker.config.json` change, because Stryker does not see changes in those helper files (SEC-02). Record it in `plan.md` "Deviations" with Fernando's approval, since the 2026-11-12 deviation said "local runs stay full".
3. **CI cache key hashing `tests/support/**`.** Keep it. The key is needed because Stryker does not track `tests/support/` (SEC-02); the domain tests use `grid-*.ts`, `action-interpreter.ts` and `feasibility-oracle.ts` from there. The cost is that T028 (`test-database.ts`) and T029 (the `jest.mock` helper) force one full run (about 25 min, under the 40 min timeout) that is unrelated to the domain. It is small in practice: `package-lock.json` already changes in T024, so the first D2 run is full anyway, and a PR is normally pushed once or a few times. Prefer to land all D2 changes to `tests/support/` before the first push; if the cost ever matters, move the database helper to a folder outside the hash (and add it to the structure list of `docs/architecture.md` through ADR-004's consequences), not narrow the glob.
4. (From `plan.md:39`) The `osv-scanner` exception for `drizzle-kit` is conditional and correctly left to Fernando; no action now.

### 8. Prettier

I could not run Prettier. Reading the files, the tables of `plan.md` (constitution check, deliveries, data, dependencies, risks, deviations) and of this section keep every column at one width, and the nested code block in T024 sits at the list indentation Prettier uses; the Planner reports that `prettier --write` was run afterwards, which fits what I see. The long rows of the table above were written in the same style; `npm run verify` (Format step) is the authority.

### Verdict

- **Blocking:** one (D2-A-01): the open `[DOUBT]` about reopening a saved match. Fernando must choose before the D2 approval; recommendation A in the carved-out form above.
- **Important:** seven (D2-A-02 to D2-A-08). None needs a change of the spec or the constitution. D2-A-07 needs a task (and no ADR).
- **Minor:** nine (D2-A-09 to D2-A-17), plus the small hardening points of the T024 regex.
- The spec, plan and tasks are otherwise consistent: IDs, moved examples (E-026, E-027), names, text keys, layer rules, dependency reasons and constitution principles 1–5 check out. After the Planner resolves D2-A-01 to D2-A-08 and Fernando answers the doubts, phase 4 for D2 can close. No change level reclassification is needed (Large, with `src/domain/` touched only in T030 and T037).

## Security · T024 (D2, 2026-11-13)

Audit of the uncommitted T024 working tree on branch `001-planificador-v1-d2` (base `ab065a5`): `package.json`, `package-lock.json`, `app.json`, `eslint.config.js`, `.prettierignore`, `osv-scanner.toml` and the installed packages in `node_modules/`. Method: `docs/security.md` "Audit of each change", the lockfile, the package sources, `npm ls`, the GitHub advisory and the three scanners of `scripts/verify.sh`.

### Dependencies

| Package                 | Version | Type | Licence    | Maintenance (npm, 2026-11-13)             | Install script          | Native code                                                                   | Network                                                                                                                                                      |
| ----------------------- | ------- | ---- | ---------- | ----------------------------------------- | ----------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `expo-sqlite`           | 58.0.17 | app  | MIT        | Expo, published 2026-11-12, SDK 58 line   | None                    | Yes (Kotlin, Swift, vendored SQLite)                                          | None in the native code or in `src/`. `SQLiteDevToolsClient.ts` talks to the local Expo dev tools and returns at once if `!__DEV__`                          |
| `drizzle-orm`           | 0.45.4  | app  | Apache-2.0 | `latest`, modified 2026-10-21             | None                    | No                                                                            | None in the parts the app imports. Its `netlify-db` and `planetscale-serverless` drivers use `fetch`, but they are separate subpaths that are never imported |
| `zustand`               | 5.1.0   | app  | MIT        | Modified 2026-11-06                       | None                    | No                                                                            | None. The `devtools` middleware talks to the Redux DevTools browser extension: do not use it                                                                 |
| `drizzle-kit`           | 0.31.11 | dev  | MIT        | Modified 2026-11-06                       | None                    | No (bundles esbuild binaries)                                                 | Dev tool only; no telemetry found in `bin.cjs`; its database drivers are never run by `db:generate` / `check`                                                |
| `better-sqlite3`        | 13.1.1  | dev  | MIT        | Modified 2026-11-11, `engines node >= 22` | None (`gypfile: false`) | Yes: prebuilt `.node` files shipped inside the package (darwin, linux, win32) | None. It downloads nothing at install, so no binary is fetched from outside the registry                                                                     |
| `@types/better-sqlite3` | 9.6.0   | dev  | MIT        | DefinitelyTyped                           | None                    | No                                                                            | None                                                                                                                                                         |

Transitive additions: 89 lockfile entries added, none removed, no version of an existing package changed. The new ones are `await-lock`, `@drizzle-team/brocli`, `tsx`, `node-addon-api` (8.9.2, nested in `better-sqlite3`), `@esbuild-kit/*` and `esbuild` binaries (0.18.20, 0.25.12, 0.28.2), all dev except `await-lock`. The large line churn of `package-lock.json` (about 4,800 lines) is the new `license` fields and flag changes npm wrote, not version changes. The only `hasInstallScript` entries are `@parcel/watcher`, `fsevents` and the three `esbuild` copies, which are the same kinds as before T024 (esbuild is new, dev only, and is the usual platform-binary check, no download).

### Checks of the task

- **`better-sqlite3` cannot reach the app bundle.** It is in `devDependencies`. The lockfile marks it `devOptional` (an optional peer of `drizzle-orm`), which npm uses for a package needed by dev tools and only optional for production. `npm ls esbuild --omit=dev` and `npm ls drizzle-kit --omit=dev` are empty. Nothing in `src/`, `app.json` or `scripts/` imports it today, and the plan allows it only from `tests/support/test-database.ts`. Metro bundles only what is imported, and `eslint.config.js` lets `src/data` import only `expo-sqlite` and `drizzle-orm`.
- **No new permission, no plist key.** The `expo-sqlite` plugin (`plugin/build/withSQLite.js`) only writes Gradle and Podfile properties (`expo.sqlite.*`), and only when options are passed; `app.json` passes none, so it writes nothing. `node_modules/expo-sqlite/android/src/main/AndroidManifest.xml` is an empty `<manifest>`. No `ios/` or `android/` folder exists in the repository. The `INTERNET` permission already in the generated manifest comes from the template and the dev client before T024 (the Implementer's before and after lists are identical); it is handled by the release checklist ("Block the Internet permission in the Android production build").
- **`app.json`** still has `android.allowBackup: false` and no new scheme or permission. The only change is the `expo-sqlite` plugin entry.
- **Children's data (principle 5).** None of the packages sends data out. `expo-sqlite` stores in the app's private storage, and the backup config plugin planned in the plan decides what leaves in backups (T025/T026, audited there).
- **Diff hygiene.** `gitleaks` finds no secrets (history and working tree). The diff holds no unexpected files: `.prettierignore` and the `src/data/migrations/` ESLint ignore only cover the generated migrations (T027), which are not hand-written.

### The esbuild exception (GHSA-67mh-4wv8-2f99)

Verified, not only copied from the request:

- `npm ls esbuild` shows `esbuild@0.18.20` only under `drizzle-kit > @esbuild-kit/esm-loader > @esbuild-kit/core-utils`. `drizzle-kit` itself and `tsx` use 0.25.12 and 0.28.2, which are above the first patched version (0.25.0).
- The advisory (medium, CVSS 5.3, `AV:N/AC:H/UI:R`, affects esbuild `<= 0.24.2`) is about the CORS headers of esbuild's own development server, `serve`. `@esbuild-kit/*` does not call `serve` (no match in its sources), and it only compiles files for the Node loader.
- It is a dev tool: `npm ls ... --omit=dev` is empty, so it never reaches the app bundle. `@esbuild-kit/esm-loader` is deprecated on npm ("Merged into tsx"), and `drizzle-kit` still pins it, so there is no fixed version we can install.

Entry added to `osv-scanner.toml` (expiry 2027-02-10, 89 days; Fernando approved it on 2026-11-13 in the chat). The file header now also names 2026-11-13 and `drizzle-kit`.

### Results of the scanners (as in `scripts/verify.sh`)

| Step                                                                           | Result                                                                                                                                |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| `osv-scanner scan source --lockfile=package-lock.json`, before the entry       | 1 new finding: esbuild 0.18.20, GHSA-67mh-4wv8-2f99 (medium 5.3); the 9 older exceptions filtered                                     |
| the same, after the entry                                                      | "No issues found" (10 filtered), exit 0                                                                                               |
| `npm audit --omit=dev --audit-level=high`                                      | exit 0 (no high or critical). The full `npm audit --audit-level=high` also exits 0 (39 moderate or low, development tools, none high) |
| `gitleaks git --redact --no-banner` and `gitleaks dir`                         | 72 commits and the working tree scanned, no leaks                                                                                     |
| `semgrep scan --config p/typescript p/react p/secrets --error ... src scripts` | exit 0, no findings                                                                                                                   |

### Findings

| #          | Severity | Finding                                                                                                                                                                                                                                                                                                                                                                                | Status                                              |
| ---------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| SEC-T024-1 | Minor    | `osv-scanner` warns that `ignoreUntil` is deprecated in favour of `effectiveUntil`. The new entry uses `ignoreUntil` like the nine existing ones, so the format stays consistent. Migrating all entries is a separate small change, not needed before the next scanner major version.                                                                                                  | Open, no action now                                 |
| SEC-T024-2 | Minor    | `better-sqlite3` is not imported anywhere yet. When T028 creates `tests/support/test-database.ts`, check that it is the only importer (`grep -rn "better-sqlite3" src app` must stay empty) and that `drizzle-orm` is imported only through the `drizzle-orm/expo-sqlite` and `drizzle-orm/better-sqlite3` subpaths, never from the package root, so no unused driver code is bundled. | Open, for T028                                      |
| SEC-T024-3 | Minor    | `zustand`'s `devtools` middleware must not be used in the stores: it would push the state, with children's names, to the Redux DevTools extension in dev builds. `persist` is not wanted either (the database is the only storage).                                                                                                                                                    | Open, for T037 and T041; the Codex review can check |
| SEC-T024-4 | Minor    | The exception for `esbuild` 0.18.20 expires on 2027-02-10, like the nine existing ones (2027-02-08): renew or remove all of them together. It can be dropped earlier if `drizzle-kit` stops depending on `@esbuild-kit/esm-loader`.                                                                                                                                                    | Open                                                |

No blocking and no important finding. T024 meets the Security gate: every package has a reason in `plan.md`, a compatible licence, active maintenance, no install script that downloads code, no network use in the app, and no new permission.

## Security · T026 (D2, 2026-11-13)

Audit of the whole `plugins/with-backup-exclusion.js` (Android part, committed in T025 as `0eb41ce`, and iOS part, uncommitted) against constitution principles 3 and 5, RF-088 and E-028. Method: reading the plugin, its tests and `app.json`; `npx expo prebuild --no-install --clean` run in a temporary copy outside the repository (no `ios/` or `android/` in the repository, nothing committed); inspection of the generated files; `swiftc -parse` of the generated `AppDelegate.swift`; a small standalone Swift program that runs the block on macOS; `npx jest tests/plugins` (52 passed); `gitleaks dir` (no leaks).

### Android (prebuilt output)

- `AndroidManifest.xml` has `android:allowBackup="false"`, `android:dataExtractionRules="@xml/data_extraction_rules"` and `android:fullBackupContent="@xml/full_backup_content"` once each on `<application>`. `app.json` has `android.allowBackup: false` and lists the plugin once.
- `data_extraction_rules.xml` has `<cloud-backup>` and `<device-transfer>`, each with the nine domains (`root`, `file`, `database`, `sharedpref`, `external`, `device_root`, `device_file`, `device_database`, `device_sharedpref`). `full_backup_content.xml` has the same nine. Files are overwritten, so a second prebuild cannot leave a stale rule.
- No permission was added by the plugin. The `INTERNET` permission comes from the template and the dev client and stays on the release checklist.

### iOS (prebuilt output)

- **Placement.** The tagged block `with-backup-exclusion-ios` appears once, inside `application(_:didFinishLaunchingWithOptions:)`, before `let delegate = ReactNativeDelegate()`, so it runs before React Native and before any JavaScript can open the database. In SDK 58 React Native starts in `SceneDelegate`, after this function, so the order is guaranteed. `swiftc -parse` accepts the generated file.
- **Same folder as expo-sqlite.** `node_modules/expo-sqlite/ios/SQLiteModule.swift` defines `defaultDatabaseDirectory` as `appContext.config.documentDirectory + "SQLite"` (the `cacheDirectory` branch is `tvOS` only, and `app.json` has no tvOS target). `AppContextConfig` sets `documentDirectory` to `FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first` when no scoped directory is given, which is what the block uses. Same path.
- **Cannot delete data.** The block only calls `createDirectory(withIntermediateDirectories: true)` (a no-op on an existing folder, it does not touch the content) and `setResourceValues`. I ran the block twice on a folder holding a file: the file was still there and the attribute was set (`xattr` showed `com.apple.metadata:com_apple_backup_excludeItem`). Not run on the iOS simulator: that device check of T026 is still the Implementer's or Fernando's.
- **Scope.** The attribute is on the directory, so everything inside it (database, `-wal`, `-shm`) is skipped by iCloud and computer backups, including files created later. It does not cover anything stored outside `Documents/SQLite` (see SEC-T026-3).

### What happens when `setResourceValues` fails

The `catch {}` swallows both `createDirectory` and `setResourceValues` errors. Judgement: acceptable for the behaviour (the plan and constitution say the app never blocks the coach, so it must open), but not acceptable as silent. If the write fails, the folder stays included in iCloud and computer backups and nobody can tell: children's names could reach iCloud without any trace. How likely: low (the call fails on a full disk, a damaged volume or a missing folder, and a missing folder is already handled by `createDirectory`). How long: the block runs at every launch, so it heals itself on the next successful launch, and iCloud backups usually run while the device is idle and charging, so the exposure window is short but real. Safer handling inside the plan (no change to the plan, the failure is still ignored for the user): keep the `do/catch`, but in the `catch` write one fixed message with `NSLog`, for example `NSLog("with-backup-exclusion: the database folder could not be excluded from backups")`. It must not print the error, the path or any name (a path under `Documents` has no player data, but the rule is no data in logs, and a fixed text is simplest to audit). Optionally read the value back after setting it (`resourceValues(forKeys: [.isExcludedFromBackupKey])`) and use the same message if it is not `true`. A test can check that the `catch` is not empty and holds no interpolation.

### Findings

| #          | Severity  | Finding                                                                                                                                                                                                                                                                                                                        | Status                                                              |
| ---------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| SEC-T026-1 | Important | `catch {}` hides a failed exclusion, so children's data could stay in iCloud and computer backups with no signal. Replace it with a `catch` that writes a fixed `NSLog` message, with no error, path or data, as described above, and add a test for it. The behaviour stays the same for the user (the app still opens).      | Open, for the Implementer before the T026 commit (small, same task) |
| SEC-T026-2 | Minor     | The device check of T026 (`xattr` on the simulator after `prebuild --platform ios`) has not been run. The macOS program proves the API behaviour, not the simulator path. Run it before closing D2, or in the T029 dev build.                                                                                                  | Open, for Fernando or the Implementer                               |
| SEC-T026-3 | Minor     | Only `Documents/SQLite` is excluded. Anything else the app stores later (another folder, a file, `AsyncStorage`, a `directory` argument of `openDatabaseSync`) would be backed up. T029 must open the database with no `directory` argument (the task already says so); the Codex review and the audit checklist now check it. | Open, checked in T029 and later                                     |
| SEC-T026-4 | Minor     | The block is a plain string with no tvOS branch, while expo-sqlite uses the cache folder on tvOS. The app has no tvOS target, so there is no gap today; if one is ever added, revisit.                                                                                                                                         | Accepted                                                            |
| SEC-T026-5 | Minor     | Android `dataExtractionRules` also takes effect only on Android 12+, and `fullBackupContent` on 11 and lower; both files are written, so there is no gap. Android 12+ transfer to a new device is covered by `<device-transfer>`. The E-028 device test (new phone has no data) is still manual.                               | Accepted, manual check in step 9                                    |

### Verdict

- **Blocking:** none.
- **Important:** one (SEC-T026-1), a small hardening of the `catch` inside the same task.
- **Minor:** four (SEC-T026-2 to SEC-T026-5).
- Can T026 be committed? Yes, once the Implementer replaces the empty `catch {}` with the fixed-message handling and its test, and `scripts/verify.sh` is green. The Android part meets principle 5 as it is. The Security files changed by this audit are `docs/security.md` and this section.

## D2 verification (2026-11-13)

- **Scope:** verifier run for D2 close (T061) on branch `001-planificador-v1-d2`, HEAD `8ff01b8`, clean working tree before the run. Nothing was changed, committed or fixed; T057 and T061 remain unticked.
- **Mutation time (D2 rule 4):** the full local run `STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify` passed (exit 0) in **6 min 13.8 s** total; Stryker itself took 5 min 20 s (804 mutants, 24 files, 1,161 tests). The incremental run `STRYKER_INCREMENTAL=1 npm run verify`, right after it, passed (exit 0) in **1 min 8.8 s** total; Stryker took 17 s and reused the file. On CI, the first full run after T024, T080, T028 and T029 is still to be recorded (see T061 Done-when).
- **Steps of the full run (all green):** types, lint (`--max-warnings 0`), format, focused or skipped tests (none), Jest with coverage (197 suites, 2,694 tests, all passed), traceability, `drizzle-kit check` ("Everything's fine"), Expo Doctor (20/20), Stryker, `npm audit`, `osv-scanner` (no issues), gitleaks (no leaks in 115 commits), semgrep ("No issues found").
- **Coverage:** global Jest coverage statements 98.78 %, branches 96.32 %, lines 98.93 %. `src/domain/` (24 non-test files, from `coverage/lcov.info`): lines 316/316 = **100.00 %**, branches 172/178 = **96.63 %**. Threshold 90 % met.
- **Mutation score:** `src/domain/` **94.78 %** (467 killed, 23 timed out, 27 survived, 0 no coverage), above the 80 % threshold. Per file, the D2 domain files are: `squad-validation.ts` 100 % (0 survivors), `match-input.ts` 100 % (0), `match-date.ts` 100 % (0). `team-order.ts` has no mutants generated ("n/a", 2 errors): see minor finding M1.
- **Traceability (`node scripts/check-traceability.mjs`):** "Traceability OK (2 specs checked)". My own check, with the same name rules, confirms it for D2: all 86 RF/E IDs on the 43 ticked D2 task lines have a Jest test name, and none is covered only by a Maestro flow. The Maestro-written IDs (E-001, E-003, E-005 … E-032 and the RF-010 … RF-087 listed in `e2e/`) all also have Jest tests. Of the 120 IDs in `spec.md`, 109 have a Jest test name; the 11 without one (RF-015, RF-018, RF-020, RF-021, RF-022, RF-024, RF-028, RF-029, RF-039, RF-074, RF-075) all belong to D3 (T067–T078). **No ID of US1–US4 lacks a test.**
- **Undo survivors (`src/domain/undo.ts`, 8 from the Stryker HTML report; the JSON report is not written, so the list comes from the clear-text output):**
  - L32:45 `/^(P|OT)/` → `/(P|OT)/`: **equivalent**; a column key always starts with `P` or `OT`.
  - L97:8 `...entry.filter(non-X)` → `...entry`, and L97:33 → `filter(() => true)`: **equivalent**; the starter list is then applied again at the end of the entry, so every X still gets its second chance after the non-X changes. Only the order of `changes` can differ.
  - L98:8 and L98:33 (the starter list widened to all changes): **equivalent**; the duplicated non-X changes are no-ops by the line-112 guard.
  - L105:7 `cellState(...) !== "starter"` → `true`: **equivalent**; when the cell is already a starter, the line-112 guard skips it anyway.
  - L112:9 `if (cellState(...) === change.state) continue;` → `if (false) continue;`: **defence only**; it fires only with a history that does not match the grid (a cell already in the state it would take). Real actions cannot build that history (`pruneHistory`), as `plan.md` "Test strategy" documents.
  - L123:20 loop start `history.length - 1` → `history.length + 1`: **equivalent**; the extra index reads `undefined`, is treated as an empty entry and skipped.
  - No undo survivor is left unclassified.
- **Other domain survivors (19, in files not in the documented `undo.ts` list):** `bounded-flow.ts` 9, `marking.ts` 5, `rule-feasibility.ts` 2, `column.ts` 1, `overtime.ts` 1, `player-order.ts` 1. Their total (27) equals the count of the D1 CI run (review.md, D1 verification: 27 survived), so they are probably the same set, but no section records them one by one. See M2.
- **Repo checks:** `git ls-files ios android` is empty; `/ios` and `/android` are in `.gitignore`. No `console.` in `src/`. No `fetch(`, `XMLHttpRequest`, `WebSocket` or `EventSource` in `src/`. No `eslint-disable`, `@ts-ignore` or `@ts-expect-error` in the code (they appear only in docs, the review and coverage output). No `.only` or `.skip` in the tests, except the fixture strings of `tests/scripts/check-focused-tests-patterns.test.ts`, which the check script tests on purpose. Every `src/` file is within 250 counted lines: ESLint `max-lines` (skipping blank and comment lines) passed in the full run; the largest counted file is about 248 lines.
- **Deviations (`plan.md` "Deviations"):** 22 rows in D2. Their status: 20 are approved by Fernando (D1 PR, or chat of 2026-11-12 and 2026-11-13); **2 are still without approval**, recorded as "Implementer's choice, for Fernando's review": (a) 2026-11-13, "FK columns are NOT NULL"; (b) 2026-11-13, "T082 uses the SDK 58 drop-in `DateTimePicker` of @expo/ui in one file instead of two platform files". No row says "pending approval" literally.
- **Maestro (not run):** the verifier did not run the Maestro flows; they need a Release build on the simulator or emulator. The T036, T048 and T056 flows, and the other flows in `e2e/`, are still not run. T061 requires them run before the close.

### Findings

- **Blocking (for the T061 close, not for verify):**
  - B1: the Maestro flows listed in T061 (`us1-teams-and-players`, `us1-form-interruption`, `us2-match-and-call-up`, `us3-planning`, `us3-interruption`, `us4-warnings`) have not been run. Output must be recorded before T061 is ticked.
  - B2: the Codex review (`scripts/review.sh`) and the Security review of D2 are not in this section.
- **Important:**
  - I1: two D2 deviations have no approval from Fernando (FK columns NOT NULL; T082 single-file `DateTimePicker`). Approval must be recorded in `plan.md` "Deviations".
  - I2: the 19 non-`undo.ts` survivors are not listed per file in any review section, so the rule "a survivor not previously known is a finding" cannot be checked row by row. The Reviewer should list them with their classification.
- **Minor:**
  - M1: `team-order.ts` gets no mutants ("n/a", 2 errors). Stryker reports no survivors there, but the file has no tested mutants; confirm the reason is the compile errors.
  - M2: the traceability script checks only that each ID appears in some test name; the Maestro-only rule of D2 rule 7 is checked by hand here, not by the script.
  - M3: the D2 close is verified locally only; the CI runs after T024, T080, T028 and T029 (full) and the incremental ones are still to be recorded.

**Result:** verify green (full and incremental). No blocking finding from the machine checks; B1 and B2 are gates still open for T061.

## Security · D2 close (2026-11-13)

Full audit of delivery D2 (T024–T061, T080–T086) on branch `001-planificador-v1-d2`, HEAD `a53789a`, clean tree, 85 commits and 385 files against `main`. Role: `.agents/roles/security.md`, checklist: `docs/security.md` "Audit of each change". Method: reading the code and the generated native files, plus the scanners of `scripts/verify.sh` run here. Nothing in the code was changed.

### What was run

| Check                                                                                                    | Result                                                                                                                                                                                                                                                                      |
| -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm audit --omit=dev --audit-level=high`                                                                | exit 0: 0 high, 0 critical. It lists 1 low and 20 moderate, all reachable only through optional peers (`expo-router` > `@testing-library/react-native` > `jest`, and `expo` CLI tools: `glob`, `minimatch`, `deepmerge`); full `npm audit`: 39 (1 low, 38 moderate), 0 high |
| `osv-scanner scan source --lockfile=package-lock.json`                                                   | "No issues found", exit 0 (10 vulnerabilities filtered by `osv-scanner.toml`)                                                                                                                                                                                               |
| `gitleaks git` and `gitleaks dir`                                                                        | 116 commits and the working tree: no leaks                                                                                                                                                                                                                                  |
| `semgrep scan` (p/typescript, p/react, p/secrets) on `src`, `scripts` and `plugins`                      | exit 0, no findings                                                                                                                                                                                                                                                         |
| `npx expo prebuild --no-install --clean` in a temporary copy outside the repository (deleted afterwards) | Android and iOS generated; `git status` of the repository stays clean; no `ios/` or `android/` in the repository (`/ios` and `/android` are in `.gitignore`)                                                                                                                |
| `swiftc -parse` of the generated `AppDelegate.swift`                                                     | accepted, no errors                                                                                                                                                                                                                                                         |

### 1. Dependencies

- `package.json` has no dependency added after T024 (audited in "Security · T024"): the diff against `main` holds exactly the T024 set (`expo-sqlite`, `drizzle-orm`, `zustand`; dev: `drizzle-kit`, `better-sqlite3`, `@types/better-sqlite3`) and two Expo patch bumps. `package-lock.json` changed in T024 and T027 only.
- `better-sqlite3` is `devOptional` in the lockfile (optional peer of `drizzle-orm`). `npm ls --omit=dev` still shows it under `drizzle-orm` because npm lists optional peers. It cannot reach the app: nothing in `src/` imports it, and the package has no `android/`, `ios/`, `expo-module.config.json` or `react-native.config.js`, so Expo autolinking does not link it.
- `osv-scanner.toml`: 8 `[[IgnoredVulns]]` entries (10 advisories with aliases), every one with reason, expiry and Fernando's approval (2026-11-10 and 2026-11-13). Expiry: 7 entries on 2027-02-08 (90 days from 2026-11-10) and the esbuild one (GHSA-67mh-4wv8-2f99) on 2027-02-10 (89 days). All within the 90-day limit and not expired today. All are development or build tools; none is in the app bundle. SEC-T024-4 stays: renew or remove all together before 2027-02-08, otherwise CI turns red on that day.
- `.github/workflows/verify.yml`: `permissions: contents: read`, actions pinned to full SHAs, gitleaks and osv-scanner downloaded with SHA-256 checks, semgrep pinned. `.github/dependabot.yml` covers `github-actions` only (npm updates are by hand on purpose). No finding.

### 2. Backup plugin (`plugins/with-backup-exclusion.js`)

Generated output confirmed, same as in "Security · T026":

- **Android manifest:** `<application>` has `android:allowBackup="false"`, `android:dataExtractionRules="@xml/data_extraction_rules"` and `android:fullBackupContent="@xml/full_backup_content"`, once each. `app.json` has `android.allowBackup: false` and lists the plugin once. Both XML files exclude the nine domains; `data_extraction_rules.xml` has `<cloud-backup>` and `<device-transfer>`.
- **iOS `AppDelegate.swift`:** the tagged block `with-backup-exclusion-ios` appears once (begin and end markers), inside `application(_:didFinishLaunchingWithOptions:)` and before `let delegate = ReactNativeDelegate()`. It builds the folder from `.documentDirectory` + `"SQLite"`, creates it, sets `isExcludedFromBackup`, deletes nothing. SEC-T026-1 is fixed: the `catch` writes the fixed `NSLog("Backup exclusion of the database folder failed")` with no error, path or data (`tests/plugins/with-backup-exclusion-ios-logging.test.ts` covers it).
- **Same folder as the database:** `src/data/database.ts:19` calls `openDatabaseSync(DATABASE_NAME)` with one argument; `src/data/database.test.ts:67` asserts that no `directory` argument is passed (SEC-T026-3 closed for D2). No other place stores data on the device: `git grep` finds no `AsyncStorage`, `SecureStore`, `expo-file-system`, `localStorage` or `MMKV` in `src/`.

### 3. Data layer (`src/data/*`)

- **Queries:** only Drizzle builders (`select/insert/update/delete` with `eq`, `and`, `inArray`, `onConflictDoUpdate`); all values are bound parameters. The only `sql` templates: `src/data/grid-repository.ts:139` (`sql\`${matches.overtimeCount} + 1\``, a column reference, no input) and the CHECK constraints in `src/data/schema.ts:25,58,61,105,107`(static text). No SQL string built by concatenation or interpolation (regex over`src/`found none). The only raw`execSync`calls are the two fixed PRAGMAs at`src/data/database.ts:21-22`.
- **Pragmas:** `foreign_keys = ON` and `journal_mode = WAL` are set before `migrate` (`database.test.ts:82,96,104` prove it). The WAL and shared-memory files live in the same `SQLite` folder, so the iOS exclusion covers them. `migrations/bundle.ts` is generated by `scripts/bundle-migrations.mjs` from the journal and the SQL files; the script uses Node built-ins only, reads everything before writing and renames a temporary file, so it never leaves a half-written bundle. The migration SQL has only `CREATE TABLE`/`CREATE INDEX`.
- **Rollback:** multi-row writes run in `db.transaction` (`match-repository.ts:36`, `grid-repository.ts:101,149`, `call-up-repository.ts:45`); a throw rolls back. `openAppDatabase` closes the client and rethrows if a pragma or the migration fails (`database.ts:27-30`). Ownership of entries is checked before the first write (`grid-repository.ts:62-83`).
- **No logging:** no `console`, `NSLog` or log call in `src/`; `eslint.config.js:125` has `no-console: error`. Errors are swallowed into `unchanged`/`saveFailed`/`notFound` states with fixed texts, so no error message with SQL or names reaches the screen.
- **Layers:** `src/data` may import only `expo-sqlite` and `drizzle-orm` (`eslint.config.js:44`); `app` and `ui` may not (`:52`). `src/data/database.source.test.ts` checks that `expo-sqlite` is imported only from `src/data/`.

### 4. Navigation and screens

- **Route parameters:** every dynamic route reads its id with `useLocalSearchParams` and parses it through `parseTeamId` / `parseMatchId` (`src/state/route-params.ts:9-17`): only the canonical text of a positive safe integer is accepted; arrays, `01`, `1e3`, `+1`, `-1` and spaces give `null` and the screen shows `NotFound`. Files: `teams/[teamId]/index.tsx:17`, `edit.tsx:15`, `players/new.tsx:15`, `matches/new.tsx:15`, `matches/[matchId]/index.tsx:82`, `call-up.tsx:23`, `new-player.tsx:16`.
- **Routes carry only numeric ids.** Every `router.push`/`replace` builds `/teams/${id}`, `/matches/${id}/...` from a parsed or database id; names, categories and notes are never in a path or query string. A team name appears only as the native header title (`teams/[teamId]/index.tsx`, `Stack.Screen options`), which is not part of any URL.
- **Deep links (`planificadorperiodos://`):** the scheme opens the routes `/`, `/teams/new`, `/teams/<id>`, `/teams/<id>/edit`, `/teams/<id>/players/new`, `/teams/<id>/matches/new`, `/matches/<id>`, `/matches/<id>/call-up`, `/matches/<id>/new-player`. On open they only read (`openTeam`, `openMatch`, `loadTeams`: `select` only; the new-match draft `reset` is in memory). Every write (`createTeam`, `updateTeam`, `addPlayer`, `createMatch`, `addToCallUp`, `removeFromCallUp`, `createPlayerInMatch`, `saveCellChanges`, `addOvertime`, `removeLastOvertime`) is called only from a button `onPress`, a form submit or a cell tap. No route deletes anything on open. The call-up and new-player routes also refuse a link whose id differs from the open session (`view.matchId !== id`, `call-up.tsx:30`, `new-player.tsx:21`), so a crafted link cannot act on another match. Until the database is open, `_layout.tsx:26` renders nothing, so no link reaches a screen too early. An unmatched path shows Expo Router's default unmatched screen with the typed path only (no data).
- **Network and SDKs:** no `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `Linking`, `WebBrowser` or analytics in `src/`; `eslint.config.js:126-140` forbids the four globals (also through `globalThis`/`window`/`self`/`global`). `expo-web-browser`, `expo-device`, `expo-constants`, `expo-linking` are installed (template) but imported by no file in `src/`. No third-party SDK, no telemetry.
- **Zustand (SEC-T024-3 closed):** stores use `zustand/vanilla` `createStore` and `useStore` only (`src/state/*-store.ts`, `new-match-draft.ts`); no `devtools`, `persist` or `zustand/middleware` anywhere.
- **expo-sqlite dev tools:** the only `expo-sqlite` import is `src/data/database.ts`; no `SQLiteProvider`, `useSQLiteContext`, change listener or `__DEV__` code in `src/`. The package's own dev client returns at once outside `__DEV__` (T024 audit).
- **Names in the UI only:** the player name is interpolated into a confirmation title (`call-up.tsx:62`, `t("confirm.removeFromCallUp.title", { name })`). `escapeValue: false` in `src/i18n/index.ts:12` is correct for React Native Text (no HTML) and the text is not logged or sent anywhere.

### 5. Configuration

- `app.json`: scheme `planificadorperiodos`; no `permissions` list, no `extra`, no `updates`, no keys; plugins: `expo-router`, `expo-splash-screen`, `expo-status-bar`, `expo-web-browser`, `expo-sqlite` (no options), `./plugins/with-backup-exclusion.js`. `ios.supportsTablet: true`; no `eas.json`.
- **Generated Android manifest** (debug-oriented prebuild): permissions `INTERNET`, `SYSTEM_ALERT_WINDOW`, `VIBRATE`, `READ_EXTERNAL_STORAGE` and `WRITE_EXTERNAL_STORAGE` (both `maxSdkVersion=32`). They are Expo's baseline permissions plus the dev client, not requested by app code. A second intent-filter scheme `exp+planificador-periodos` comes from `expo-dev-client`. See finding SEC-D2-1.
- **Generated iOS `Info.plist`:** `NSLocalNetworkUsageDescription`, `NSBonjourServices` (`_expo._tcp`), `NSAllowsLocalNetworking` and the `exp+planificador-periodos` URL scheme come from `expo-dev-client`; `NSAllowsArbitraryLoads` is `false`. `ITSAppUsesNonExemptEncryption` is not set. See SEC-D2-1 and SEC-D2-2.
- `.gitignore` covers `/ios`, `/android`, `.env*.local`, `*.jks`, `*.p8`, `*.p12`, `*.key`, `*.mobileprovision`, `*.pem`, `coverage/`, `reports/`. `git ls-files` shows no `.env`, key, certificate, `.db`, `.sqlite` or Firebase file.

### 6. Tests and support

- `better-sqlite3` is imported by three files, all under `tests/` and never by `src/` or a route: `tests/support/test-database.ts:1` (the in-memory database helper, as planned), `tests/data/expo-sqlite-double.ts:9` and `tests/data/migration-sql.test.ts:5`. SEC-T024-2 asked that no file of `src/` or the app imports it, and that `drizzle-orm` is imported only through its `better-sqlite3` subpaths in the helper: both hold (`tests/data/test-database.test.ts:81-102` checks them on the source text). Justification of the second one: Jest has no native `expo-sqlite`, and `src/data/database.ts` must be tested with the real `openDatabaseSync`, pragmas and migrator; the double is registered with `jest.mock("expo-sqlite")` and runs on a real SQLite file so WAL and foreign keys behave as on a device. The third one (`migration-sql.test.ts`) is a test that runs the SQL files directly. None of the three is reachable from the bundle, because Metro follows imports from `src/app/` and no `src/` file imports `tests/`. `tests/data/expo-sqlite-double.ts` writes only to a `mkdtemp` folder in the OS temporary directory.
- Test data: only invented first names (`Ana`, `Bea`, `Eva`, `Marta`, `Juan Carlos`) and numbers; no real names, no emails, no keys. gitleaks is clean over the whole history.
- Maestro flows (`e2e/*.yaml`): use `clearState`, the app id and one `openLink: planificadorperiodos://matches/1`; no credentials or URLs.

### Findings

| #        | Severity                      | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Fix                                                                                                                                                                                                                                                                                                                                                              |
| -------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SEC-D2-1 | Important, before the release | `app.json` has no `android.blockedPermissions`. The prebuilt manifest asks for `SYSTEM_ALERT_WINDOW`, `VIBRATE`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE` and `INTERNET`, none used by the app (offline, no files, no overlay). The iOS plist also carries the dev-client local-network keys and the `exp+planificador-periodos` scheme. Not exploitable in D2 (no release build exists, no `eas.json`), but principle 3 and "Unnecessary permissions" need them gone in the published build. | Before the first release, add `android.blockedPermissions` (the four above, and `INTERNET` for the production profile only, because Metro needs it in development), build a Release/production profile without `expo-dev-client` effects, review the merged manifest and plist, and run MobSF. Already on the "Before each release" list; two items added there. |
| SEC-D2-2 | Minor, before the release     | `ITSAppUsesNonExemptEncryption` is not in `Info.plist`; App Store Connect will ask on every upload. The app uses no encryption of its own.                                                                                                                                                                                                                                                                                                                                                             | Set `ios.config.usesNonExemptEncryption: false` in `app.json` when the first iOS build is prepared.                                                                                                                                                                                                                                                              |
| SEC-D2-3 | Minor (not a leak)            | `src/app/_layout.tsx:16-21`: if `initializeDatabase()` rejects (failed migration, full disk), the error is swallowed (`() => undefined`), `ready` stays false, the layout renders `null` and `hideAsync()` is never called, so the coach sees the splash screen forever with no message. No data is exposed, and swallowing the error is right for privacy (no error text), but the app is unusable and silent. It is not covered by a spec text, so it is a product decision, not a Security change.  | Ask Fernando; if wanted, show a fixed Spanish message from `es.json` (no error text, no path) and call `hideAsync()` in the failure branch.                                                                                                                                                                                                                      |
| SEC-D2-4 | Minor                         | The 8 `osv-scanner.toml` entries expire on 2027-02-08 and 2027-02-10 (SEC-T024-1 and SEC-T024-4 still open): the `ignoreUntil` key is deprecated in favour of `effectiveUntil`; on those dates CI fails if nothing is renewed.                                                                                                                                                                                                                                                                         | Renew or drop them together before 2027-02-08, and migrate to `effectiveUntil` then.                                                                                                                                                                                                                                                                             |
| SEC-D2-5 | Minor, not verified           | SEC-T026-2 (the `xattr` check on the iOS simulator or a device) is still open: Fernando's, as agreed. Nothing here proves the attribute is set on a real install. The Android E-028 test (a new phone receives no data) is also manual.                                                                                                                                                                                                                                                                | Fernando: after the first iOS dev build, `xattr -l <app container>/Documents/SQLite` must show `com.apple.metadata:com_apple_backup_excludeItem`; at T061 record the result.                                                                                                                                                                                     |
| SEC-D2-6 | Minor, informational          | `package-lock.json` marks `better-sqlite3` as `devOptional` and `npm ls --omit=dev` lists it through the optional peer of `drizzle-orm`. It is harmless today (no native code to autolink, nothing imports it), but a future change that imports it from `src/` would be caught only by `tests/data/test-database.test.ts:81`.                                                                                                                                                                         | None now. The existing test is the control.                                                                                                                                                                                                                                                                                                                      |

### What I could NOT verify

- **No device or simulator.** I did not run the app, the Maestro flows, an iOS simulator or an Android emulator. So not verified: that the `isExcludedFromBackup` attribute is really set on the simulator or device (SEC-T026-2 / SEC-D2-5); that Android honours the rule files on a real backup and transfer; that the `NSLog` line appears when the write fails; that a deep link on a device opens the routes described (read from the code and the tests only).
- **Release artefacts.** There is no release build, so I did not run MobSF on an APK or an IPA, nor inspect a release manifest or `Info.plist`; the manifest and plist above are from `prebuild`, which includes the dev client. The "Before each release" list stays open.
- **GDPR and store declarations** ("collects no data") are release tasks, not checked here.
- **Codex review** (`codex-review.md`) was not read; this audit is independent of it.

### Verdict

- **Blocking:** none.
- **Important:** one (SEC-D2-1), for the first release, not for D2.
- **Minor:** five (SEC-D2-2 to SEC-D2-6).
- From a security standpoint, D2 can be published (merged and used in development builds). Principles 3 and 5 hold in the code: no network, no player data in logs or URLs, parameterised queries, backups excluded on both platforms (generated output checked), no write on opening a route. The remaining gates are device checks (SEC-D2-5) and the release list, not D2 code. Files changed by this audit: this section and `docs/security.md` (checklist items added).

## Codex review · D2 (2026-11-13)

Run: `scripts/review.sh specs/001-planificador-v1` at commit `883d584` (branch `001-planificador-v1-d2` against `main`), 2026-11-13 18:46. Full output: [codex-review.md](codex-review.md).

Summary: 6 findings in total. BLOCKING 4, IMPORTANT 1, MINOR 1. Codex verdict: changes requested. Status of all six: Open.

- **F1 · BLOCKING · An unknown team can reuse and save another team's abandoned draft.** File: `src/state/new-match-draft.ts:101`. Codex: `reset()` returns without clearing the previous team identity or fields when the requested team does not exist. The route checks only whether the ID is syntactically valid. Reproduced: reset for team A, enter unsaved text, reset for nonexistent team 9999, then `create()` saves the abandoned draft under team A. Breaks RF-082 and the planned not-found handling. Proposed fix: invalidate the draft before loading, handle missing teams and read failures explicitly, and render `NotFound` unless initialization succeeds. Add a regression test covering an abandoned draft followed by an unknown-team route.
- **F2 · BLOCKING · Grid sizing can disable scrolling while rows are clipped.** File: `src/ui/grid/match-grid.tsx:35` and `src/app/matches/[matchId]/index.tsx:114`. Codex: layout uses the entire window height, but the screen never supplies `chromeHeight`; it also omits the call-up button and phone toolbar. For a 1024 × 768 tablet with 12 players, a 44-point header and a 24-point legend, it produces 716 points of grid content with vertical scrolling disabled. Lower rows become unreachable. The isolated layout tests supply heights the real screen does not supply. RF-076 to RF-081 are therefore not satisfied. Proposed fix: measure the actual grid viewport and derive sizes and scrolling from it. Adjust the surrounding controls and warning layout to preserve the tablet's 12-row guarantee. Test the assembled screen with realistic measured heights.
- **F3 · BLOCKING · A failure after a committed write leaves saved data and published state inconsistent.** File: `src/state/squad-store.ts:118` and `src/state/match-session-marks.ts:40`. Codex: actions perform fallible reads after their repository transaction has committed. Reproduced: `createTeam()` returns `saveFailed` after `listTeams()` throws, but one team is already stored; retrying creates a duplicate. A tap followed by a failing `listPlayers()` saves the mark, throws, leaves the displayed grid empty, records no Undo entry and leaves `saveFailed` false. Call-up publication has the same pattern. Contradicts RF-085 and the documented save/publish guarantees. Proposed fix: prepare publication before committing, or include all fallible preparation in the transaction and publish only after success. Do not merely catch the post-commit exception. Add tests that fail the reads following successful writes, including retry and Undo assertions.
- **F4 · BLOCKING · Players created from a match do not appear when returning to the team screen.** File: `src/app/teams/[teamId]/index.tsx:21`. Codex: the team loads only on mount. Creating a player from the match updates SQLite and the match session, while the mounted team screen retains its old squad store. Reproduced: SQLite contains two players sharing number 7, but the squad store still publishes one player and no duplicate warning. Returning through Back preserves that stale screen. Breaks RF-035 and RF-069. Proposed fix: refresh the team on focus or update its store after successful player creation. Add a complete team, match, new player, Back-to-team test checking both the player and the duplicate warning.
- **F5 · IMPORTANT · Device-dependent tasks are marked complete without their required results.** File: `specs/001-planificador-v1/tasks.md:881`. Codex: T036, T048, T056 and T060 are ticked although their completion criteria require successful platform runs, and their reports explicitly say those runs never happened. Static YAML checks do not establish native picker, interruption, scrolling or performance behaviour. Proposed fix: keep those tasks pending until the required outputs are recorded, or explicitly revise their completion criteria through the approved workflow.
- **F6 · MINOR · The summary reports a nonexistent missing text.** File: `specs/001-planificador-v1/summary.md:311`. Codex: it says the spec lacks `grid.addOvertime`, but that row exists at `spec.md:500`. Proposed fix: remove the stale claim from the summary and the corresponding task report.

Codex's category results: RF/E implementation, tests and scope (F1 to F5; full spec incomplete through approved D3 deferrals; no unrelated product additions). Constitution, layers, conventions and glossary (F1 to F4 affect specified behaviour and persistence guarantees; no additional findings). Test integrity (F1 to F5 expose coverage gaps; no skipped tests; the deleted placeholder home-screen test has recorded authorisation in T033). Security (no additional findings; device backup and release-permission checks remain unverified). Explanation accuracy (F6; persistence guarantees overstated given F3). Simplicity and efficiency (no findings).

Codex's checks: TypeScript, ESLint, traceability, focused-test checks and 1,166 domain cases through an in-memory runner passed. The state reproductions used real in-memory SQLite. Standard Jest was blocked by cache writes in the read-only environment; coverage, Stryker, full verification and device behaviour were not independently confirmed by Codex.

### Verdict (Codex review · D2)

Not approved for closing. Four BLOCKING findings (F1 to F4) are open and must be resolved, through phase 6, before phase 8 can pass again. F5 (IMPORTANT) needs a fix or the developer's recorded acceptance as pending. F6 (MINOR) is a suggestion.

F1: fixed in 802e63c
F4: fixed in f2001a7

F3: fixed in ae302f3

F2: fixed in 9502f00

## Codex review · D2 re-run (2026-11-13)

Run: `scripts/review.sh specs/001-planificador-v1` at commit `840d72e` (branch `001-planificador-v1-d2` against `main`), 2026-11-13 19:31. Full output: [codex-review.md](codex-review.md). The first run's output is kept in the scratchpad only; its findings are the ones listed above (F1 to F6).

Summary: 4 findings in total. BLOCKING 2, IMPORTANT 1, MINOR 1. Codex verdict: **changes requested (not approved)**.

- **BLOCKING · Android assigns a time without user selection.** File: `src/ui/date-time-field.tsx:59`. Codex: the inline time picker is always mounted, using 12:00 when `time` is null. The installed `@expo/ui` Android implementation emits its initial value from `LaunchedEffect`; this handler immediately stores it. Consequently, an untouched match can save 12:00, and clearing a previously selected time can restore 12:00. This violates RF-025 and RF-083/E-032. The test double emits only simulated user selections, hiding the defect. Proposed fix: open the Android picker explicitly, commit only a confirmed selection, and unmount it after confirmation or dismissal. Test initialization and clearing with native-equivalent callbacks.
- **BLOCKING · The tablet's 12-row guarantee remains broken.** File: `src/app/matches/[matchId]/index.tsx:111`. Codex: measuring the viewport fixes unreachable rows, but the surrounding controls still consume too much height. On the reference 1024 × 768 tablet, the call-up button, warning banner, vertical legend and headers leave fewer than the 528 points required for twelve 44-point rows. A six-period match with twelve players and one player marked in P1–P4 demonstrates this state. RF-081 requires the twelve rows to fit without scrolling. The new tests explicitly accept scrolling at these smaller viewports instead of enforcing that requirement. Proposed fix: compact the tablet controls, banners and legend; test the assembled screen with warnings present and assert twelve visible rows without scrolling. Previous finding F2 is only partially resolved.
- **IMPORTANT · Team and player forms cannot scroll around the keyboard or overflow.** Files: `src/ui/team-form.tsx:51`, `src/ui/player-form.tsx:41`. Codex: both forms use a fixed `View` without scrolling or keyboard avoidance. On short landscape viewports, particularly with validation messages or the keyboard visible, lower controls extend beyond the usable area without a way to scroll them into view. This undermines RF-076's orientation support. Proposed fix: use keyboard-aware, scrollable form containers. Verify that fields, errors and Save remain reachable in landscape with the keyboard open.
- **MINOR · Mutation cache excludes test setup files.** File: `.github/workflows/verify.yml:60`. Codex: the cache hashes helpers and configurations but omits `tests/setup/**`, including `fast-check-mutation.ts`, which Stryker loads. Changes to property-test configuration can therefore reuse stale mutant results. Proposed fix: add `tests/setup/**` consistently to the restore key, restore prefix and save key.

Codex's category results: RF/E coverage and scope (findings 1 to 3; full v1 remains incomplete through the approved D3 deferrals; no unrelated product additions). Constitution, layers, conventions and glossary (no additional findings). Test integrity (findings 1 and 2 expose coverage gaps; finding 4 affects verification; no unapproved deletion, skipping or weakening; the placeholder test deletion has recorded authorisation). Security (no new application-security findings; native backup and production-permission checks remain pending). Explanation accuracy (the assertion that F2 is fixed overstates the result, see finding 2). Simplicity and efficiency (no findings).

Codex's validation: TypeScript, ESLint, source formatting, traceability and focused/skipped-test checks passed. All 1,166 domain cases passed through an in-memory runner. Gitleaks passed. Standard Jest was blocked by cache writes in the read-only environment; coverage, Stryker, full verification and device behaviour were not independently confirmed.

### Verdict (Codex review · D2 re-run)

Not approved for closing. Two BLOCKING findings are open (Android time default; tablet 12-row guarantee, which also means F2 is only partially resolved). One IMPORTANT (form scrolling) and one MINOR (mutation cache key) are open. Status of all four: Open.

forms: fixed in ab6fe40, cache key: fixed in 190e524 (IMPORTANT and MINOR of the re-run; pending Codex confirmation).

Android time: fixed in 4d809eb

tablet 12 rows: fixed in e70d2d8

## Codex review · D2 third run (2026-11-14)

Run: `scripts/review.sh specs/001-planificador-v1` at commit `3e03a1e` (branch `001-planificador-v1-d2` against `main`), 2026-11-14 08:46. Full output: [codex-review.md](codex-review.md). The previous run's output is kept in the scratchpad only.

Summary: 5 findings in total. BLOCKING 4, IMPORTANT 0, MINOR 1. Codex verdict: **changes requested (not approved)**. Status of all five: Open.

- **1 · BLOCKING · Returning from another match link leaves the original grid unavailable.** File: `src/app/matches/[matchId]/index.tsx:80`. Codex: Reproduced: open match 1, navigate to `/matches/999`, then Back. The pathname returns to match 1, but the shared session is `closed`; its mounted screen never reloads. Proposed fix: guard cleanup by the owning match ID and restore the requested session when focus returns with a missing or different session. Preserve Undo when returning from child routes. Add this navigation regression test.
- **2 · BLOCKING · The save-error banner overlaps «Guardar».** Files: `src/ui/save-error-banner.tsx:17`, `src/ui/team-form.tsx:77`, `src/ui/player-form.tsx:65`. Codex: The banner now sits inside the scroll content but remains absolutely positioned at its bottom. Since Save is the last element in normal flow, the banner covers it after a failure. Existing tests invoke its handler directly and cannot detect the overlap. Proposed fix: render form errors in normal flow, or reserve space for the overlay. Verify that Save remains visible and physically tappable after failure.
- **3 · BLOCKING · The 12-row guarantee excludes supported smaller tablets.** File: `src/ui/grid/tablet-budget.ts:9`. Codex: The budget assumes 768 points is the shortest tablet height, while the approved tablet threshold is 600. Direct evaluation at 900 × 600, with twelve players, produces `verticalScroll: true`, violating RF-081. Proposed fix: cover the 600-point boundary in both orientations and reconcile the layout with the twelve-row requirement. If the planned 44-point minimum row height makes that impossible, resolve that constraint through the specification workflow.
- **4 · BLOCKING · Compact warnings can become permanently unreadable.** File: `src/ui/warnings/warning-strip.tsx:57`. Codex: The strip caps content at 80 points and hides overflow, while the legend wraps without a height limit. Additional wrapping, particularly in portrait or with larger system text, clips required explanations without any way to reveal them, contrary to RF-087. Proposed fix: make all warning content reachable within the bounded strip, or use a responsive layout that preserves it. Test rendered bounds and accessibility, beyond checking that Text nodes exist.
- **5 · MINOR · The picker explanation describes the previous implementation.** File: `specs/001-planificador-v1/summary.md:153`. Codex: It says there is one picker file and Android is always open. Android now uses a separate component and explicitly opened dialogs. Proposed fix: update this paragraph to match the current implementation.

Codex's category results: RF/E coverage and scope (findings 1 to 4; D3 omissions are approved deferrals; no unrelated product additions found). Constitution, layers, conventions and glossary (behavioural violations above; no additional structural findings). Test integrity and effectiveness (coverage gaps above; no unapproved deletion, skipping or weakening; the placeholder-test deletion has recorded authorisation). Security (no new findings from static inspection; production permissions and device backup verification remain pending as documented). Explanation accuracy (finding 5; reachability claims also need adjustment following findings 2 to 4). Simplicity and efficiency (no additional findings).

Codex's validation: TypeScript, ESLint, source formatting, traceability and focused/skipped-test checks passed. With cache writes disabled in memory, 1,772 existing tests passed; nine startup tests remained blocked by temporary-file permissions. The navigation reproduction failed as described. Full verification, coverage, mutation testing and device behaviour were not independently confirmed.

### Verdict (Codex review · D2 third run)

Not approved for closing. Four BLOCKING findings (1 to 4) are open and must be resolved, through phase 6, before phase 8 can pass again. Finding 5 (MINOR) is a suggestion. Status of all five: Open.

Findings 3 and 4: fixed in f575fd3.

Findings 1 and 2: fixed in 9029fc2 and ac5dde1.

## Codex review · D2 fourth run (2026-11-14)

Run: `scripts/review.sh specs/001-planificador-v1` at commit `bf8bf3b` (branch `001-planificador-v1-d2` against `main`), 2026-11-14 09:22. Full output: [codex-review.md](codex-review.md). The previous run's output is kept in the scratchpad only.

Summary: 5 findings in total. BLOCKING 3, IMPORTANT 1, MINOR 1. Codex verdict: **changes requested (not approved)**. Status of all five: Open.

- **1 · BLOCKING · SQLite exposes the database through development tooling.** File: `src/data/database.ts:19`. Codex: `openDatabaseSync(DATABASE_NAME)` automatically registers this connection with Expo's development inspector. The installed implementation opens a WebSocket and supports exporting the database and returning query results, including player names. This violates RF-011 and constitution principles 3 and 5 in the development builds used by this project. Expo documents that the inspector is [automatically enabled in development](https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/#browse-an-on-device-database). Proposed fix: prevent this database from registering with DevTools—for the installed version, `useNewConnection: true` bypasses registration—and test that opening it under `__DEV__` creates no inspector connection or export handlers. Update the security report accordingly.

- **2 · BLOCKING · Returning to a form can save a match for another team.** File: `src/app/teams/[teamId]/matches/new.tsx:22`. Codex: Every mounted form shares one draft, but `ready` is initialized only once. Reproduced through the real routes: open team 1's form, push team 2's form, press Back, then «Guardar». The pathname belongs to team 1, while SQLite stores the match under team 2. The regression assertion fails with **expected team 1, received team 2**. This breaks RF-025 and RF-082. Proposed fix: give each form its own draft, or restore and validate draft ownership when focus returns. Add this two-team navigation regression, asserting both the saved team and call-up.

- **3 · BLOCKING · Native pickers are not constrained to Spanish.** Files: `src/ui/date-time-field.tsx:34`, `src/ui/date-time-field-android.tsx:35`. Codex: i18next controls the surrounding labels, but the native controls inherit their platform locale. The iOS picker receives no `locale`; Android uses the device configuration and default system button labels. On an English-configured device, the form therefore includes English native UI, contrary to RF-012 and constitution principle 7. The picker doubles conceal this. Proposed fix: configure Spanish native localization, supply the supported picker locale and translated Android button labels, and verify on devices configured in English. The [SDK 58 picker API](https://docs.expo.dev/versions/v58.0.0/sdk/ui/drop-in-replacements/datetimepicker/) exposes these locale and button-label controls.

- **4 · IMPORTANT · The floating save error overlaps the phone toolbar.** Files: `src/ui/save-error-banner.tsx:31`, `src/app/matches/[matchId]/index.tsx:147`. Codex: The phone toolbar occupies the screen's bottom edge. The error banner is rendered afterward, absolutely positioned 16 points above that same edge, without reserved space. After a failed operation, it covers part of the toolbar labels and intercepts taps in that area. The form correction did not address this placement. Proposed fix: position the banner above the toolbar or reserve its space. Verify physical button reachability after failed Undo and overtime operations.

- **5 · MINOR · The learning explanation still shows the removed session implementation.** Files: `specs/001-planificador-v1/summary.md:222`, `specs/001-planificador-v1/tasks.md:878`. Codex: The summary describes a `useState` initializer and unconditional cleanup; T084 says no focus event is used. The current implementation uses `useFocusEffect` and ownership-guarded cleanup. Proposed fix: replace the obsolete snippet and update T084 and the corresponding plan explanation to describe `useOwnSession`.

Codex's category results: RF/E implementation, tests and scope (findings 1 to 4; no unrelated product additions found; D3 and device verification remain pending). Constitution, layers, conventions and glossary (findings 1 and 3 violate constitutional requirements; no additional structural findings). Test integrity and effectiveness (coverage gaps above; no skipped tests or unapproved weakening found; placeholder-test deletion has recorded authorization). Security (finding 1; no additional query-parameterization, application-log or dependency-justification findings; release-permission and backup checks remain pending). Explanation accuracy (finding 5; the security assurance also needs correction following finding 1). Simplicity and efficiency (no additional findings).

Codex's validation: TypeScript, ESLint, source and configuration formatting, traceability, focused/skipped-test detection and Gitleaks passed. With cache writes disabled in memory, 2,310 existing tests passed; nine startup tests were blocked by temporary-file permissions. Full verification, coverage, Stryker and device behaviour were not independently confirmed. No repository files were changed.

### Verdict (Codex review · D2 fourth run)

Not approved for closing. Three BLOCKING findings (1 to 3) and one IMPORTANT finding (4) are open and must be resolved, through phase 6, before phase 8 can pass again. Finding 5 (MINOR) is a suggestion. Status of all five: Open.

Findings 1 and 3: fixed in cb7999c and ed00114 (2026-11-14). Not verified on a device: the inspector behaviour and the pickers' language (Android calendar names follow the device language: residual risk in `plan.md` Deviations).

Findings 2, 4 and 5: fixed in ed67f6d, e927e15 and 190b149 (2026-11-14). Not verified on a device.

## Codex review · D2 fifth run (2026-11-14)

Run: `scripts/review.sh specs/001-planificador-v1` at commit `932978f` (branch `001-planificador-v1-d2` against `main`), 2026-11-14 13:56. Full output: [codex-review.md](codex-review.md). The previous run's output is kept in the scratchpad only.

Summary: 4 findings in total. BLOCKING 2, IMPORTANT 1, MINOR 1. Codex verdict: **changes requested (not approved)**. Status of all four: Open.

- **1 · BLOCKING · Android native UI still follows the device language.** File: `src/ui/date-time-field-android.tsx:36`. Codex: Translating the dialog buttons leaves calendar headings, month/day names and native controls in the device language. The installed implementation reads `LocalConfiguration.current.locales[0]`; the picker's `locale` property is [iOS-only](https://docs.expo.dev/versions/v58.0.0/sdk/ui/drop-in-replacements/datetimepicker/#locale). Fourth-run finding 3 therefore remains partially unresolved against RF-012 and constitution principle 7. Proposed fix: configure Spanish localization for the Android native controls and verify both pickers on an English-configured device. Tests must cover more than button labels.

- **2 · BLOCKING · Returning to team forms shows a false not-found state.** Files: `src/app/teams/[teamId]/players/new.tsx:19`, `src/app/teams/[teamId]/edit.tsx:19`. Codex: Both routes load their team only once while sharing the squad store. Reproduced for each: open team 1's form, push team 2's equivalent form, then Back. Team 1's route displays «No se ha encontrado» because the store still belongs to team 2. Two additional navigation tests failed on this assertion. This breaks RF-013/RF-016. Proposed fix: restore or isolate each form's team state when focus returns, and validate route ownership when saving. Add both navigation regressions.

- **3 · IMPORTANT · The three-button toolbar exceeds the reference phone width.** File: `src/ui/grid/grid-toolbar.tsx:64`. Codex: After adding an overtime, the unwrapped row contains all three Spanish labels, fixed padding and gaps. Its natural width is approximately 400 points, exceeding the supported 375-point portrait viewport. The final action extends beyond the screen; existing tests check button presence without checking bounds. Proposed fix: allow wrapping or distribute available width between responsive buttons. Verify all labels and touch areas at 375 points with an overtime present.

- **4 · MINOR · Current explanations still contradict the implementation.** Files: `specs/001-planificador-v1/summary.md:158`, `plan.md:680`, `tasks.md:882`. Codex: The summary still says errors float on match/call-up screens, while they now use normal flow. The plan and T084 still prohibit focus events, while `useOwnSession` uses `useFocusEffect`. Proposed fix: update these passages to describe the final banner placement and ownership-guarded session restoration.

Codex's category results: RF/E coverage and scope (findings 1 to 3; full v1 remains incomplete through approved D3 deferrals; no unrelated product additions found). Constitution, layers, conventions and glossary (finding 1 violates the Spanish-only principle; no additional structural findings). Test integrity and effectiveness (coverage gaps above; no unapproved deletion, skipping or weakening found; the deleted placeholder test has recorded authorization). Security (no additional findings; device backup and production-permission checks remain pending). Explanation accuracy (finding 4). Simplicity and efficiency (no findings).

Codex's validation: types, lint, formatting, traceability, focused-test detection and Gitleaks passed. With cache writes disabled only in memory, 2,518 tests passed; 23 tests were blocked by temporary-file permissions. Full verification, coverage, mutation testing and device behaviour were not independently confirmed. No repository files were changed.

### Verdict (Codex review · D2 fifth run)

Not approved for closing. Two BLOCKING findings (1 and 2) and one IMPORTANT finding (3) are open and must be resolved, through phase 6, before phase 8 can pass again. Finding 4 (MINOR) is a suggestion. Status of all four: Open.

Findings 2, 3 and 4: fixed in e4ad5eb (finding 2), f053b37 (finding 3) and 42ed4a6 (finding 4).

## Codex review · D2 sixth run (2026-11-15)

Run: `scripts/review.sh specs/001-planificador-v1` at commit `582fedf` (branch `001-planificador-v1-d2` against `main`), 2026-11-15 09:14. Full output: [codex-review.md](codex-review.md). The previous run's output is kept in the scratchpad only.

Summary: 2 findings in total. BLOCKING 1, IMPORTANT 0, MINOR 1. Codex verdict: **changes requested (not approved)**. Status of both: Fixed in 864302a (2026-11-15).

- **1 · BLOCKING · Phone landscape warnings can make the grid inaccessible.** Files: `src/ui/warnings/warning-strip.tsx:66`, `src/app/matches/[matchId]/index.tsx:136`. Codex: On phones, warnings have neither a height bound nor a surrounding scroll container. In a 667 × 375 window, a six-period match with 13 players and one player marked in P1–P4 displays both banners and three legend entries. Together with the call-up button, toolbar and navigation header, these consume the grid's available height. Enabling scrolling inside the collapsed grid cannot make its cells reachable. This violates RF-010, RF-076 and RF-080. Existing tests inject viewport heights and miss this surrounding layout problem. Proposed fix: bound and scroll the phone warnings while reserving usable grid space. Verify this assembled scenario in landscape, including after a save failure.

- **2 · MINOR · Current documentation retains superseded instructions.** Files: `specs/001-planificador-v1/plan.md:754`, `plan.md:769`, `tasks.md:829`, `summary.md:333`. Codex: These passages still describe an overlay error banner, a 600-point tablet threshold and approvals as pending. The implementation uses normal flow and 768 points; later documentation records the approvals. Proposed fix: update current design, completion criteria and pending lists. Keep superseded decisions explicitly marked as historical.

Codex's category results: RF/E coverage and scope (finding 1; full v1 remains incomplete through approved D3 deferrals; device-dependent checks remain pending; no unrelated product additions found). Constitution, layers, conventions and glossary (finding 1 affects required behaviour; no additional structural findings). Test integrity and effectiveness (finding 1 exposes a coverage gap; no unapproved deletion, skipping or weakening found; the deleted placeholder test has recorded authorization). Security (no additional findings from static inspection; backup behaviour and release permissions still require the documented device and artifact checks). Explanation accuracy (finding 2). Simplicity and efficiency (no findings).

Codex's validation: types, lint, source formatting, traceability, focused-test detection and Gitleaks passed. With Jest cache writes disabled only in memory, 2,570 tests passed; 25 were blocked by temporary-file permissions. Full verification, coverage, Stryker and native layout behaviour were not independently confirmed. No repository files were changed.

### Verdict (Codex review · D2 sixth run)

Not approved for closing. One BLOCKING finding (1) is open and must be resolved, through phase 6, before phase 8 can pass again. Finding 2 (MINOR) is a suggestion. Status of both: Fixed in 864302a (2026-11-15).

## Codex review · D2 seventh run (2026-11-15)

Run: `scripts/review.sh specs/001-planificador-v1` at commit `7bbbf37` (branch `001-planificador-v1-d2` against `main`), 2026-11-15 09:53. Full output: [codex-review.md](codex-review.md). The previous run's output is kept in the scratchpad only.

Summary: 2 findings in total. BLOCKING 1, IMPORTANT 0, MINOR 1. Codex verdict: **changes requested (not approved)**. Status of both: Fixed in `c2ea193` (finding 1: each mounted form owns the draft by `formId`) and in the following docs commit (finding 2).

- **1 · BLOCKING · Returning to another form for the same team can silently reuse an already-created match.** Files: `src/app/teams/[teamId]/matches/new.tsx:31`, `src/state/new-match-draft.ts:165`. Codex: Reproduced through the real routes and in-memory SQLite: open team 1's new-match form, push another new-match form for team 1, save it, return from its grid to the first form, then press Save. Only one match exists: the first form reopens the previously created match. Draft ownership checks only `teamId`, so returning to the first form skips initialization and retains the second form's cached `created` result. Subsequent saves bypass validation and persistence. This breaks RF-025 and RF-082. Existing navigation tests cover different teams and miss this case. Proposed fix: give each mounted form its own draft, or track ownership with a unique form instance identifier. On returning to a displaced form, initialize its draft and clear the unrelated saved result. Add a regression that edits fields after returning and verifies a distinct match with those values.
- **2 · MINOR · Current explanations still contain superseded statements.** Files: `specs/001-planificador-v1/summary.md:343`, `specs/001-planificador-v1/tasks.md:834`. Codex: The summary says a sixth review never happened. T053 still describes 600 points as the tablet boundary and puts landscape-phone buttons in the toolbar. Current code uses 768 points and places landscape-phone buttons in the header. Proposed fix: update the current summary and task scenarios; explicitly label any retained earlier decisions as historical.

Codex's category results: RF/E implementation and scope (finding 1; D3 requirements remain approved deferrals; no unrelated additions found). Constitution, layers, conventions and glossary (finding 1 affects saving guarantees; no additional structural findings). Test integrity and effectiveness (finding 1 exposes missing coverage; no unapproved deletion, skipping or weakening found). Security (no additional findings from static inspection; device backup and production-build checks remain pending). Explanation accuracy (finding 2). Simplicity and efficiency (no findings).

Codex's validation: types, lint, source and configuration formatting, traceability, focused-test detection and Gitleaks passed. With Jest cache writes disabled in memory, 2,596 existing tests passed; 25 startup tests were blocked by temporary-file permissions. The supplemental navigation regression failed as described. Full verification, coverage, mutation testing and device behaviour were not independently confirmed. No repository files were changed.

### Verdict (Codex review · D2 seventh run)

Not approved for closing when the run ended. Finding 1 (BLOCKING) fixed in `c2ea193` and finding 2 (MINOR) fixed in the docs commit after it; a new phase 8 run is needed.

## Codex review · D2 eighth run (2026-11-15)

Run: `scripts/review.sh specs/001-planificador-v1` at commit `b3e484d` (branch `001-planificador-v1-d2` against `main`), 2026-11-15 15:10. Full output: [codex-review.md](codex-review.md). The previous run's output is kept in the scratchpad only.

Summary: 2 findings in total. BLOCKING 0, IMPORTANT 1, MINOR 1. Codex verdict: **changes requested (not approved)**; Codex reported no blocking findings. Status of both: Fixed in the next commit (finding 1: E-021 amended to match D42, decided by Fernando on 2026-11-15 in chat; finding 2: both summary passages updated).

- **1 · IMPORTANT · E-021 conflicts with the approved native input behavior.** File: `src/ui/player-form.tsx:56`. Codex: The two-character limit turns typed or pasted `100` into `10`, which Save accepts. E-021 requires an invalid-number message and no saved player. The Jest rejection test bypasses native `maxLength`; the Maestro flow explicitly expects truncation and erases the field before saving. The plan approves the cap, so the contract itself is inconsistent. Proposed fix: reconcile E-021 with the approved input policy: preserve invalid input for validation, or explicitly amend the example. Add a native regression that enters `100` and presses Save.
- **2 · MINOR · Current explanations retain superseded behavior.** Files: `specs/001-planificador-v1/summary.md:114`, `specs/001-planificador-v1/summary.md:235`. Codex: The overview puts phone buttons below the grid without the landscape exception. The teaching paragraph describes draft ownership by team, although `formId` now distinguishes mounted forms of the same team. Proposed fix: update both passages to describe landscape header buttons and ownership by mounted form.

Codex's category results: RF/E implementation and scope (finding 1; full v1 remains incomplete through approved D3 deferrals and pending device checks; no unrelated additions found). Constitution, layers, conventions and glossary (no additional findings). Test integrity and effectiveness (finding 1 exposes a coverage mismatch; no unapproved deletion, skipping or weakening found). Security (no new findings from static inspection; documented release-permission and backup checks remain pending). Explanation accuracy (finding 2). Simplicity, clarity and efficiency (no findings).

Codex's validation: types, lint, source and configuration formatting, traceability, focused-test detection and Gitleaks passed. With Jest cache writes disabled in memory, 2,820 tests passed; 218 were blocked by temporary-file permissions across 15 suites. Dependency scans were blocked by DNS restrictions. Full verification, coverage, mutation testing and native behaviour were not independently confirmed. No repository files were changed.

### Verdict (Codex review · D2 eighth run)

Not approved by Codex: changes requested. No BLOCKING finding, so the phase 8 blocking gate is met, but IMPORTANT finding 1 must be fixed or explicitly accepted by the developer as pending before closing. Finding 2 (MINOR) is a suggestion. Both fixed in the next commit: finding 1 by amending E-021 (and the RF-016 criterion) to match D42, so typing or pasting 100 leaves "10" with no message and 10 is saved (Fernando, 2026-11-15, chat); finding 2 by updating `summary.md` (landscape-phone header buttons in the overview, draft ownership by mounted form in the teaching paragraph).

## Codex review · D2 ninth run (2026-11-15)

Run: `scripts/review.sh specs/001-planificador-v1` at commit `eb83ab1` (branch `001-planificador-v1-d2` against `main`), 2026-11-15 17:05. Full output: [codex-review.md](codex-review.md). The previous run's output is kept in the scratchpad only.

Summary: 0 findings in total. BLOCKING 0, IMPORTANT 0, MINOR 0. Codex verdict: no explicit approval word in the output; Codex reported no new BLOCKING, IMPORTANT or MINOR findings in any category. Whether this counts as approval is left to the orchestrator.

- No findings.

Codex's category results: RF/E implementation and scope (no findings within the approved D1/D2 delivery; full v1 remains incomplete through the documented D3 deferrals). Constitution, layers, conventions and glossary (no new findings). Test integrity and effectiveness (no findings; placeholder-test deletion and changed startup expectations have recorded authorization; amended E-021 tests match the approved two-character input policy). Security (no new findings from source inspection). Explanation accuracy (no material mismatch). Simplicity, clarity and efficiency (no findings).

Codex's validation: types, lint, source and configuration formatting, traceability, focused and skipped-test detection and Gitleaks passed. With Jest cache writes disabled in memory, 2,821 tests passed; 218 were blocked by temporary-file permissions across 15 suites. Full verification, coverage, mutation testing, fresh dependency scans and native behaviour were not independently confirmed. Maestro, device checks, backup and transfer verification and CI evidence remain pending as documented; the review does not establish completion of T061. No repository files were changed.

### Verdict (Codex review · D2 ninth run)

No open Codex findings (BLOCKING 0, IMPORTANT 0, MINOR 0). Codex did not write an explicit approval; the orchestrator decides whether this closes the phase 8 gate. The 218 tests blocked by temporary-file permissions were not run and are not covered by this review.

## Security · T087 and T088 (D2, 2026-11-14)

Scope: commits `4090040` (T087: message and Retry when the database fails to open) and `cdb06d3` (T088: blocked Android permissions). Method: read the diffs and the final files; `npx expo prebuild --platform android --no-install --clean` in two temporary copies outside the repository (no `ios/` or `android/` was created in the repository), one without `APP_VARIANT` and one with `APP_VARIANT=production`; `npm audit`, OSV-Scanner, gitleaks and Semgrep as `scripts/verify.sh` runs them. No code was changed.

### T087 · message and Retry

- **No data on screen or in logs.** `DatabaseOpenFailed` (`src/ui/database-open-failed.tsx`) shows two fixed texts from `es.json` (`db.openFailed`, `db.retry`) and takes no error prop. `useDatabaseStart` (`src/state/use-database-start.ts:34-36`) drops the rejection reason (`() => finish("failed")`) and returns only `status`, `retrying` and `retry`. No `console` anywhere in `src/` (grep, and the source test). Nothing in `src/`, `plugins/` or `app.config.js` uses `fetch`, `XMLHttpRequest` or `WebSocket`.
- **Nothing is deleted or reset.** No `deleteDatabase*` in `src/`; `openAppDatabase` still opens the same name `planificador.db`, and on failure only closes its own connection (`src/data/database.ts:23-26`). The text promises "No se ha borrado nada" and the code keeps that promise.
- **One attempt per press.** `retry` returns early unless `statusRef.current === "failed"` and no attempt is running (`use-database-start.ts:49`); the refs make two presses in one render start one attempt; the button is disabled while `retrying`. There is no timer, interval or effect that calls it again: the only automatic call is the mount effect, and `initializeDatabase()` shares the in-flight promise, so StrictMode's double effect opens once.
- **Deep link while the message shows.** `_layout.tsx:56-59` returns `null` while opening and the message while failed, so the `Stack` (and every route) is not rendered: no route code runs and no write can happen. After a successful retry the `Stack` mounts at the linked route, which is the same read-only open as a normal launch (existing audit: routes carry only numeric ids, every write is from a press).
- **Splash and rendering.** `hideAsync()` is called once the status leaves `opening` (`_layout.tsx:52-54`), so the coach no longer sees the splash forever. This closes SEC-D2-3 (silent unusable app). The earlier claim in this file that "`_layout.tsx:26` renders nothing until the database is open" is now `_layout.tsx:56`; the guarantee is the same.

### T088 · blocked permissions

- **`app.config.js` is plain and safe.** 25 lines: it reads only `process.env.APP_VARIANT`, returns `config` untouched unless the value is exactly `"production"` (`!==` strict comparison, so `Production`, `prod` or an empty value do nothing), and then adds `android.permission.INTERNET` once. No network, no file access, no `eval`, no `require` besides the CommonJS export. Semgrep clean.
- **Generated manifest, checked.** Without `APP_VARIANT`: `INTERNET` present (no marker); `SYSTEM_ALERT_WINDOW`, `VIBRATE`, `READ_EXTERNAL_STORAGE` and `WRITE_EXTERNAL_STORAGE` have `tools:node="remove"`. With `APP_VARIANT=production`: the same four plus `INTERNET` have `tools:node="remove"`. `android:allowBackup="false"`, `android:dataExtractionRules="@xml/data_extraction_rules"` and `android:fullBackupContent="@xml/full_backup_content"` are present in both; the XML files have 9 and 18 `domain` entries (nine domains, as the checklist requires). The four permissions are blocked for every profile.
- **Development keeps `INTERNET`.** Correct and necessary: the dev client and the debug build reach Metro through it. The generated `android/app/src/debug/AndroidManifest.xml` (Expo template) also adds `SYSTEM_ALERT_WINDOW` and `usesCleartextTraffic="true"` for debug builds only. Not in the release variant; I did not build one to confirm.

### Findings

| ID       | Severity                               | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Concrete fix                                                                                                                                                                                                                                                                                                                                                                                                                           |
| -------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SEC-D2-7 | Important, before the release (not D2) | The `INTERNET` block is opt-in and fails open: `app.config.js:15` blocks it only when `APP_VARIANT === "production"`. A production build made without that variable (a future `eas.json` profile that forgets `env`, a manual `eas build`, a local release) keeps `INTERNET` with no error, which breaks the control "the Internet permission is blocked in the published Android build" (principle 3). Today there is no `eas.json`, so no release can be built by mistake. | When EAS is set up: create `eas.json` with `build.production.env.APP_VARIANT = "production"` and keep the development profiles without it. Before each release, run `aapt dump permissions <apk>` (or MobSF) on the AAB/APK and require that `android.permission.INTERNET` is absent. Both are now listed in `docs/security.md`, "Before each release". Do not change the default to fail closed: it would break Metro in development. |
| SEC-D2-8 | Minor                                  | `docs/security.md` and the earlier SEC-D2-1 text still described the permissions as pending. Fixed by T088; the audit-of-each-change list had no item for `app.config.js` or for the blocked permissions.                                                                                                                                                                                                                                                                    | Done: two items added to "Audit of each change" in `docs/security.md`.                                                                                                                                                                                                                                                                                                                                                                 |
| SEC-D2-9 | Minor, not security                    | `DatabaseOpenFailed` sets no background or text colour (`database-open-failed.tsx`, `styles.screen` and `styles.message`), while `app.json` has `userInterfaceStyle: "automatic"`. In dark mode the message may be dark text on a dark window. Not verified (no device). It is a legibility question for the Reviewer and the device test, not a data risk.                                                                                                                  | Check the message on a device in light and dark mode; if unreadable, take the colours from the navigation theme or set both explicitly.                                                                                                                                                                                                                                                                                                |

SEC-D2-3 (silent splash when the database fails) is closed by T087. SEC-D2-1 stays open only for the release steps (`eas.json`, release manifest, plist, MobSF).

### Dependencies and scans

- No dependency added or changed in either commit.
- `npm audit --omit=dev --audit-level=high`: exit 0 (only moderate development-chain findings, below the gate).
- `osv-scanner scan source --lockfile=package-lock.json`: no issues; the 10 filtered vulnerabilities are the `osv-scanner.toml` exceptions already approved on 2026-11-10 (SEC-D2-4 expiry unchanged).
- gitleaks (`git --redact`, 160 commits): no leaks. Semgrep (`p/typescript`, `p/react`, `p/secrets`, over `src`, `scripts` and `app.config.js`): no findings.

### What I could NOT verify

- **No device, simulator or emulator.** Not run: the message and the Retry button on screen, a real database failure, the deep-link behaviour on a device, dark-mode legibility (SEC-D2-9).
- **No release build.** I inspected `prebuild` output only (no Gradle build, no merged release manifest, no APK or AAB, no MobSF). So not confirmed: that the merged release manifest really drops the five permissions and that the debug overlay (`SYSTEM_ALERT_WINDOW`, cleartext) does not reach the release variant; that the app works without `INTERNET` on a device.
- **iOS** was not prebuilt in this pass (T088 touches Android only); the dev-client plist residue is still on the release list.

### Verdict (Security · T087 and T088)

- **Blocking:** none. **Important:** one, for the release and not for D2 (SEC-D2-7). **Minor:** two (SEC-D2-8 fixed, SEC-D2-9 for the device test).
- From a security standpoint D2 can be published (merged and used in development builds). Files changed by this audit: this section and `docs/security.md`.

## Security · Expo SDK 58 patch updates (2026-11-17)

Scope: the uncommitted change to `package.json` and `package-lock.json` on branch `fix/expo-sdk58-patches`, made with `npx expo install --fix` after `npx expo-doctor` failed on "packages match SDK versions". Fernando approved it in the chat on 2026-11-17. Method: read the `package.json` and lock diffs, compared the lock before (`HEAD`) and after (a script over both JSON files), read the `sdk-58` changelogs of the bumped packages, grepped `src/`, ran `npm audit --omit=dev`, `npm audit` and `osv-scanner scan source --lockfile=package-lock.json` as `scripts/verify.sh` runs them, and compared the audit with a copy of the `HEAD` lock. Nothing in the code was changed and no dependency was installed.

### What changed

| Package            | Before  | After   | Kind  | Changelog, in security terms                                                                                                                                                                |
| ------------------ | ------- | ------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@expo/ui`         | 58.0.28 | 58.0.29 | patch | iOS `BottomSheet` text wrapping, Android `MenuView` items. UI only.                                                                                                                         |
| `expo`             | 58.0.25 | 58.0.26 | patch | iOS dev-server socket on port 443 for `https` bundle URLs (dev tunnel only); updated dependencies (`@expo/cli`, `@expo/metro-config`, `babel-preset-expo`, `expo-file-system`).             |
| `expo-dev-client`  | 58.0.20 | 58.0.21 | patch | Only "updated dependencies" (`expo-dev-launcher` 58.0.21, the same dev-server socket change). Development builds only.                                                                      |
| `expo-router`      | 58.0.31 | 58.0.32 | patch | `NativeTabs` fixes and warnings. Peer range of `react-native-screens` is now `^4.30.1 \|\| ^5.0.0-beta.1`; installed 4.30.1 still satisfies it. No route-parameter or link-handling change. |
| `expo-sqlite`      | 58.0.17 | 58.0.18 | patch | Web worker only (WebAssembly load). No native, path or backup change; `defaultDatabaseDirectory` is untouched, so the `Documents/SQLite` exclusion still holds.                             |
| `expo-web-browser` | 58.0.8  | 58.1.0  | minor | New optional HTTP headers for authentication sessions (Android, iOS 17.4+). Additive; no new permission.                                                                                    |
| `jest-expo`        | 58.0.14 | 58.0.15 | patch | Development only.                                                                                                                                                                           |

### Lock diff

- **Added or removed packages: none.** The set of lock entries is the same before and after (checked by script). 25 entries changed version: the 7 above plus their Expo companions (`expo-dev-launcher`, `expo-file-system`, `@expo/cli`, `@expo/metro-config`, `@expo/router-server`, `babel-preset-expo`) and unchanged-owner transitives: `noxcturnal` and its 8 platform binaries `0.1.12 -> 0.1.14` (pulled by `@expo/metro-config`, already there before), `ws` `8.22.2 -> 8.23.0` (Expo CLI), `postcss` `8.5.32 -> 8.5.33` and `@babel/plugin-transform-class-static-block` `7.29.7 -> 7.29.14` (plus a raised dependency range on `@babel/helper-create-class-features-plugin`, same installed version).
- **Install scripts:** no entry gained `hasInstallScript`. **Resolved URLs:** every `resolved` is `https://registry.npmjs.org/`. **Integrity:** present on every entry. **Licences:** all MIT.
- **Permissions and native config:** none of the changelogs mention a permission, a manifest or `Info.plist` key, or a config plugin option. `app.json` is not touched in the diff, so `allowBackup: false`, the blocked permissions and `./plugins/with-backup-exclusion.js` are as audited before.
- **Network:** the only network-related entry is the `expo` / `expo-dev-launcher` change for the development server socket (port 443 when the bundle URL is `https` with no port). It runs in development builds only; the production app has no dev launcher and no network use (principle 3 unchanged).

### `expo-web-browser` minor bump

- Not imported anywhere in `src/`, `tests/`, `plugins/` or `app.config.js` (grep for `expo-web-browser` and `WebBrowser`). It appears in `app.json` `plugins` (template entry, no options) and as a peer dependency of `expo-router`. The new auth-session headers are an opt-in argument of `openAuthSessionAsync`, which the app never calls. Its `package.json` has no `scripts`, and its plugin (`withWebBrowser`) adds no permission. Impact on the app: none.
- Minor point, not caused by this change: the package is in the app's dependencies only through the template and `expo-router`. Whether to drop it from `package.json` and `app.json` is a clean-up for the developer to decide; it is not a security finding.

### Scanners (as `scripts/verify.sh` runs them)

| Step                                                   | Before (`HEAD` lock)             | After (this change)                                                              |
| ------------------------------------------------------ | -------------------------------- | -------------------------------------------------------------------------------- |
| `npm audit --omit=dev --audit-level=high`              | exit 1: 68 (6 moderate, 62 high) | exit 1: 68 (6 moderate, 62 high)                                                 |
| `npm audit` (all)                                      | 94 (20 moderate, 74 high)        | 93 (19 moderate, 74 high)                                                        |
| `osv-scanner scan source --lockfile=package-lock.json` | same 2 findings (picomatch)      | exit 1: 2 High, `picomatch` 2.3.2 and 4.0.7, both GHSA-fc5q-39xc-vjpf (CVSS 8.7) |

The change adds no vulnerability and removes one (`eslint-config-expo` no longer appears in the full audit). Both gates fail because of a **new advisory that is not caused by this change and that the earlier audits did not see** (they ran `npm audit --omit=dev --audit-level=high` at exit 0 on 2026-11-14 and 2026-11-12):

- **GHSA-fc5q-39xc-vjpf**, `picomatch` "ReDoS through single-branch repeated extglobs", high, CVSS 3.1 `AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:H` (denial of service only), range `<=4.0.7`, **no patched version exists** (`first_patched_version` is null; npm's suggested fix is a downgrade to `expo@52`, which is not an option). The `HEAD` lock holds the same versions (`4.0.7` at the root, `2.3.2` under `anymatch`, `jest-util` and `micromatch`), so the old lock fails in the same way. The 62 "high" entries of `npm audit --omit=dev` are this one advisory propagated up the dependency tree (`expo`, `react-native`, `expo-router`, `jest`... all "depend on vulnerable versions of picomatch" or, for `react-native` and `@react-native/*`, of `tinyglobby`, which uses it).
- **Reach:** `picomatch` is a glob matcher used by Metro, Expo CLI, Jest and `anymatch` to match file paths against our own patterns, at build, test and bundle time. It is not in the application bundle that runs on the device, and no attacker controls a pattern. The risk to the app and to the children's data is none; the exposure is a slow build or test run.
- **The other findings** (glob GHSA-3g3m-2fjr-6pw4, minimatch GHSA-g3hv-75wg-m249, the four `qs` ones, esbuild GHSA-67mh-4wv8-2f99) are the existing exceptions in `osv-scanner.toml`, filtered as before (9 filtered). `GHSA-gcqx-w48m-w2h4` (deepmerge) is now reported by OSV-Scanner as an unused ignore: harmless, it can stay until its expiry or be removed.

### Findings

| ID          | Severity                                                  | Finding                                                                                                                                                                                                                                                                                                                    | Action                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ----------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| SEC-SDK58-1 | None for the bump                                         | The seven bumps and their transitive updates: no new or removed package, no install script, registry URLs and integrity present, MIT, no permission, no network use in the app, no native config change. `expo-web-browser` is unused in `src/`.                                                                           | No action. Accept the change.                                                                                                                                                                                                                                                                                                                                                                                                                    |
| SEC-SDK58-2 | Blocking for `scripts/verify.sh` and CI, not for the bump | The new picomatch advisory (high, no fix) makes `npm audit --omit=dev --audit-level=high` and `osv-scanner` exit 1, with or without this change, so `verify.sh` fails at "Dependencies" even when everything else is green. There is no exception yet, and `docs/security.md` and the role forbid ignoring it without one. | Needs Fernando's decision, not a silent fix. For OSV-Scanner: add `GHSA-fc5q-39xc-vjpf` to `osv-scanner.toml` with the reason above, an expiry of at most 90 days (2027-02-15) and his approval. `npm audit` has no exception file, so `scripts/verify.sh` line 84 would also need a temporary, recorded change (for example a documented `--audit-level=critical`, or an allowlist step) approved by him, and reverted when picomatch is fixed. |

### What I could NOT verify

- That the three Expo changelog summaries are complete: I read the `CHANGELOG.md` of each package on the `sdk-58` branch, not the diff of each published tarball. No tarball was unpacked beyond reading `expo-web-browser`'s `package.json` and plugin in `node_modules`.
- Runtime behaviour on a device (the dev-server socket change, `@expo/ui` pickers).
- Whether the advisory has a fix in a pre-release `picomatch`; the advisory database says none is published.

### Verdict (Security · Expo SDK 58 patch updates)

- **Blocking:** none for the dependency change itself (SEC-SDK58-1). **Blocking for the verification gate:** SEC-SDK58-2, independent of this change; the branch cannot go green until Fernando approves an exception for it. **Important / minor:** none.
- Files changed by this audit: this section and the "New dependencies" note in `plan.md`.

## Codex review · fix/expo-sdk58-patches (2026-11-17)

- Date: 2026-11-17 22:48
- Branch: fix/expo-sdk58-patches against main
- Commit: d871ad1

No new **BLOCKING**, **IMPORTANT** or **MINOR** findings at `d871ad1`, reviewed using `git diff main...HEAD`.

| Category                                       | Result                                                                                                                                             |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| RF/E implementation, tests and scope           | No findings within the approved D1/D2 scope. D3 requirements remain explicitly deferred; no unrelated product additions found.                     |
| Constitution, layers, conventions and glossary | No new findings.                                                                                                                                   |
| Test integrity and effectiveness               | No unapproved deletion, skipping or weakening found. The placeholder-test removal and revised startup expectations have recorded authorization.    |
| Security                                       | No new findings. Queries are parameterized; no application network calls or player-data logging found. Dependencies and exceptions are documented. |
| Explanation accuracy                           | No material mismatch between the implementation and current explanations.                                                                          |
| Simplicity, clarity and efficiency             | No findings.                                                                                                                                       |

Validation: TypeScript, ESLint, formatting, traceability, focused/skipped-test detection, diff whitespace and Gitleaks passed. With Jest cache writes disabled only in memory, **2,830 tests passed**; **233 tests across 16 suites were blocked by temporary-file permissions**. Five direct checks of the new npm-audit filter also passed.

Full verification, coverage, mutation testing, fresh dependency scans and native behavior were not independently confirmed. Maestro, device layout, backup/transfer checks, production permissions and CI evidence remain pending as documented. **T061 and the full specification are therefore not established as complete by this review.**

No repository files were changed.

Verdict as stated by Codex: no new BLOCKING, IMPORTANT or MINOR findings at `d871ad1`. Codex does not use the word "approved"; it states that T061 and the full specification are not established as complete by this review.

## Codex review · fix/team-screen-actions (2026-11-17)

Run: `scripts/review.sh specs/001-planificador-v1` at commit `d5d9846` (branch `fix/team-screen-actions` against `main`), 2026-11-17 23:07. Full output: [codex-review.md](codex-review.md).

| #    | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | File                                                                        | Severity (Codex) | Status                                                        |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------- |
| M-01 | **Move shared-store updates out of render.** [edit.tsx:19](/Users/fernandorequeninacher/code/planificador-periodos/.claude/worktrees/planificador-d2-review-3361ae/src/app/teams/[teamId]/edit.tsx:19) and [players/new.tsx:19](/Users/fernandorequeninacher/code/planificador-periodos/.claude/worktrees/planificador-d2-review-3361ae/src/app/teams/[teamId]/players/new.tsx:19) call `openTeam()` inside a `useState` initializer. This publishes Zustand updates while rendering. Opening either form reproduced React's "Cannot update a component (`TeamScreen`) while rendering a different component" warning. **Concrete fix:** perform initialization in the existing focus effect, guard rendering until the route owns the loaded team, and assert that these navigation tests emit no React warning. Apply the same cleanup to `useOpenTeam()` in the team screen. | `src/app/teams/[teamId]/edit.tsx`, `src/app/teams/[teamId]/players/new.tsx` | MINOR            | Fixed on `fix/team-forms-render-updates` (2026-11-21) as F-03 |

Codex's category results: RF/E implementation and scope (no findings within the approved D1/D2 scope; D3 remains deferred), constitution, layers, conventions and glossary (only M-01), test integrity (no unapproved deletion, skipping or weakening), security (no new findings), explanation accuracy (no material mismatch), simplicity and clarity (only M-01).

Codex's validation: 2,838 tests passed with cache writes suppressed in memory; 233 tests across 16 suites were blocked by filesystem permissions. Types, lint, committed-file formatting, traceability, focused-test detection, diff whitespace and Gitleaks passed. Full verification, coverage, mutation testing, fresh dependency scans and native behaviour were not confirmed by Codex.

**Verdict as stated by Codex:** 0 BLOCKING, 0 IMPORTANT, 1 MINOR. Codex does not use the word "approved"; it reports no blocking or important finding. Open for the orchestrator: whether M-01 is fixed now or recorded as pending, since the review does not classify it beyond Minor.

## Consistency analysis · change of 2026-11-18, time field without a time (phase 4)

Phase 4 pass for the medium change on branch `fix/match-time-empty-state` (RF-083, E-032, E-033, US2 criterion 6, keys `match.noTime` and `match.addTime`, D51, D52; tasks T089–T092). Read: the uncommitted `spec.md`, `plan.md` ("Change of 2026-11-18", decision 3, date-time-field component, Deviations row), `tasks.md` (T048, T072, T073, T089–T092), ADR-004, `scripts/check-traceability.mjs`, and the current `src/ui/date-time-field.tsx`, `date-time-field-android.tsx`, `date-time-field-shared.ts`, `src/ui/match-form.tsx`, `src/state/new-match-draft.ts`. Nothing was run (no shell, no `git diff`): the old tests were checked by listing the files that mention the time field, not by reading every test. Findings are numbered T089-A-NN.

### Findings

| #         | Severity  | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Where                                                        |
| --------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| T089-A-01 | Important | The RF-083 criterion and E-033 are written for the iOS shape and cannot be satisfied literally on Android: "while it has one, the form shows the time picker and «Quitar hora»" and E-033 "After «Añadir hora»: «12:00», time picker and «Quitar hora»". On Android the picker is a dialog that is closed once the coach confirms or cancels; what stays on screen is the «Hora» button with the time (T090 and the plan say so). Also, with the Android dialog open right after «Añadir hora», «Quitar hora» is not reachable until it is closed, so the E-033 steps need a «Cancelar» in between on Android. Fix the wording in the spec (for example "the time picker, which on Android is the «Hora» button that opens the dialog") and add the «Cancelar» step to T091's Android case, so the tests and the criterion say the same thing. | `spec.md` RF-083 criterion, E-033; `tasks.md` T090, T091     |
| T089-A-02 | Minor     | The spec header has no line for this change's approval (`Approved by` and `D2 approved by` cover earlier approvals), while the plan has "Change of 2026-11-18 … pending". Phase 4 says the approval is recorded in `spec.md` and `plan.md`: add "Change of 2026-11-18 approved by Fernando, <date>" to both when he approves.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `spec.md:3-7`; `plan.md:6`                                   |
| T089-A-03 | Minor     | T090 replaces the test "opening «Hora» and dismissing it keeps no time…" with «Añadir hora» then «Cancelar» keeps 12:00. That is a correct replacement (the old assertion was the behaviour that D52 changes), but the old test also proved a second thing: a dialog that appears saves nothing by itself (the mount guard of `PickerDialog`, from the 2026-11-14 deviation). T090 says the guard stays, but no listed test checks it any more. Keep or add one test where the dialog reports on mount and the time is not changed (after «Añadir hora» it stays 12:00 and after a real confirmation it changes), so the guard keeps a test.                                                                                                                                                                                                   | `tasks.md` T090 "Existing tests updated here"                |
| T089-A-04 | Minor     | Traceability will not fail now (the script only requires IDs of tasks ticked `[x]`, and T089–T092, T072 and T073 are not). When T089 is ticked, its line adds E-033 to the required set: make sure at least one test title of `new-match.time-states.ios.test.tsx` carries E-033 (and the Android file for T090), so the tick of T089 does not depend on T091. Titles already carry E-032 (`src/domain/match-date.test.ts`). The notes added to T048 and T073 sit in lines that do not start with `- [x]`, so they add nothing to the required set.                                                                                                                                                                                                                                                                                            | `scripts/check-traceability.mjs:27-32`; `tasks.md` T089–T091 |
| T089-A-05 | Minor     | `tests/support/new-match-fixtures.ts` and `tests/support/new-match-form.ts` mention `setTime`/`clearTime`/«Quitar hora» and the Android/iOS doubles in `tests/support/` find the «Hora» button; T089 names `new-match-form.ts` and T090 the doubles "only if needed", but `new-match-fixtures.ts` is only a comment. No action beyond checking at T089/T090 that no other test calls the time pickers (the search found only the files the tasks name).                                                                                                                                                                                                                                                                                                                                                                                        | `tasks.md` T089, T090                                        |

### Checks with no finding

- **Spec ↔ plan ↔ tasks.** RF-083, E-032, E-033, US2 criterion 6, the two keys, D51 and D52, the changelog row and the source coverage row agree with the plan's explanation, design and Deviations row and with T089–T092. D51 (12:00 always, also after «Quitar hora») and D52 (Android: «Añadir hora» sets 12:00 and opens the dialog, «Cancelar» keeps 12:00) are in the RF-083 text and are in "Done when" of T089 and T090. No `[DOUBT]` is open. ADR-004's counter (`RF-088`, `E-033`, next `RF-089` and `E-034`) is right.
- **Every criterion has a task.** Without a time (T089, T090): «Sin hora», «Añadir hora», no picker and no «Quitar hora». «Añadir hora» (12:00 in the data, picker and «Quitar hora» shown, no «Sin hora» or «Añadir hora»): T089, T090. «Quitar hora» back to the opening state: T089, T090, T091. A new match starts without a time and is saved without one: T091. 12:00 after a second «Añadir hora» (D51): T089, T090. Saved only with «Guardar» (RF-082): T091 (Back saves nothing). Details half of E-032 and the form that opens with a saved time or without it: T072 and T073. Lists unchanged (RF-074): not touched.
- **The plan's explanation matches the code.** The iPhone symptom is real in `date-time-field.tsx`: the time picker is always mounted with `toLocalDate(date, time)`, whose fallback is `hour = 12`, and «Quitar hora» only calls `onClearTime`. `match-form.tsx` already passes `state.setTime` and `state.clearTime`, and the draft's `setTime` and `clearTime` already do what is needed, so "not touched" is accurate for `match-form.tsx` and `src/state/`. `PickerDialog`, its `useRef` guard and `useState<Mode | null>` are as described. `shownTime(time)` returning `null` without a time is used by both fields today. The Android «Hora» button without a time, which the plan removes, exists today. The only claim not visible in the code is that noon protects against daylight-saving changes; it is a reason, not a fact the code states, and harmless.
- **Layers.** 12:00 is `ADDED_TIME` in `src/ui/date-time-field-shared.ts`, a picker value that reaches the draft through the existing `setTime`; the interface decides nothing about a rule, and `src/domain/`, `src/data/` and `src/state/` are not touched (so no Stryker run). Not splitting 12:00 between the draft and the details screen is a sound choice; the discarded alternatives are reasonable. `NoTime` is a presentational component with no logic. No new dependency and no ADR. The constitution check in the plan is consistent with `docs/constitution.md`.
- **The Android reading.** «Añadir hora» calls `onTimeChange(ADDED_TIME)` and `setOpen("time")`; the dialog opens on `toLocalDate(date, time)` = 12:00 because both updates are batched; «Cancelar» or a dismissal only calls `onClose`, so 12:00 stays. This is what RF-083 and D52 say, and it keeps the deviation of 2026-11-14 intact (12:00 is stored because the coach pressed «Añadir hora», not because a picker appeared). Only the wording problem in T089-A-01 remains.
- **The split of E-032.** Putting the details half in T072 and T073 (D3) is acceptable: the details screen does not exist, so a test of it cannot be written now, and T091 covers the form half with the real «Guardar». E-032 already has a domain test with its ID, and T072's "Done when" now carries the criterion, so the half is not lost. Traceability does not fail now or at the tick of T089–T092 (see T089-A-04). Open point for D3: T072 must not be ticked without a test titled E-032 for the details.
- **The old tests to update.** For each file the tasks list (`new-match.date-time.test.tsx`, `.edge.test.tsx`, `.date-time-native.test.tsx`, `.date-time-native.ios.test.tsx`, `.date-time-locale.test.tsx`, `tests/e2e/us2-flow.test.ts` and the Maestro flow), the tests that are replaced are those whose assertion was the old behaviour (a time picker or a «Hora» button with no time, «Cancelar» leaving no time, a second «Quitar hora»), and each replacement keeps its intent; the others only press «Añadir hora» first and keep their assertions. Coverage is not weakened, with the one reservation in T089-A-03.
- **Level and Security.** Medium is right: it changes existing behaviour (RF-083, E-032, US2) and touches no `src/domain/`, so it is not small, and it adds no feature, so it is not large. Security is not needed: no dependency, data, navigation or configuration is touched (the texts in `es.json` are not configuration), as T092 says.

### Verdict

**Ready for approval, once the Important finding T089-A-01 is fixed in the spec and T091** (one sentence in RF-083 and E-033, and a «Cancelar» step in the Android case of T091). There is no blocking finding and no open `[DOUBT]`. The minor findings (T089-A-02 to T089-A-05) can be done with the approval or during phase 6. No code is touched before Fernando approves the spec and the plan; the approval line is to be recorded in both (T089-A-02).

## Verification · time field without a time (T089–T091, 2026-11-18)

- **Scope:** verifier run (phase 7) for the change of 2026-11-18 on branch `fix/match-time-empty-state`, at commit `3043310` (T091), with T089 `21d55d3` and T090 `d21ed32` before it. Clean working tree before the run. Nothing was changed, fixed or ticked: T089–T092 stay as they are in `tasks.md`.
- **Result: green.** `npm run verify` exited 0 in **1 min 0.4 s** total (`npm run verify`, 219 s CPU). Output saved in the session scratchpad; the summary below is copied from it.
- **Steps (all passed):** types (`tsc --noEmit`), lint (`--max-warnings 0`), format (`prettier --check .`, "All matched files use Prettier code style!"), focused or skipped tests (none), Jest with coverage (**250 suites, 3,163 tests, all passed**, 0 snapshots), traceability ("Traceability OK (2 specs checked)"), `drizzle-kit check` ("Everything's fine"), Expo Doctor (**20/20**), dependencies (`npm audit`: no unapproved high or critical advisories; `osv-scanner`: "No issues found", with the 11 filtered advisories already approved on 2026-11-10, 2026-11-13 and 2026-11-17), secrets (gitleaks: "no leaks found", 179 commits scanned), static analysis (semgrep: "All checks passed").
- **Mutation testing:** skipped by the script, as there are no changes in `src/domain/` (`git diff` against `origin/main` is empty for that path). `FORCE_MUTATION=1` was not used, because the change touches no domain code. The `ios/` folder was not moved: Stryker never ran, so the ENOTSUP problem with `ios/Pods` did not appear.
- **Coverage (global, from the Jest output):** statements 98.78 % (1300/1316), branches 96.87 % (558/576), functions 98.38 % (427/434), lines 98.98 % (1169/1181). Thresholds: 90 % in `src/domain/` (not changed here) and 80 % of mutants (not run).
- **Acceptance criteria of RF-083, E-032 (form half) and E-033, with the passing tests that carry their IDs.** Counts come from `npx jest -t 'E-032'` (89 passed) and `npx jest -t 'E-033'` (67 passed) run on the same tree; the full run above is the authority for pass or fail.
  - **RF-083 · no field where the date or the time is typed as text:** `tests/e2e/us2-flow.test.ts` "RF-083 E-032: the pickers are the real native ones on both platforms: no date or time is typed" (static check of the Maestro flow).
  - **RF-083 · without a time: «Sin hora» and «Añadir hora», no time picker, no «Quitar hora»:** `src/ui/date-time-field.test.tsx` "RF-083 E-032 …: with time null the field shows «Sin hora» and «Añadir hora» …"; `src/ui/date-time-field-android.test.tsx`; `tests/app/new-match.time-states.ios.test.tsx` "RF-083 E-033: a new form shows «Hora», «Sin hora» and «Añadir hora», and no time picker …"; `tests/app/new-match.time-states.android.test.tsx` "RF-083 E-033: a new form shows the button «Fecha», the label «Hora», «Sin hora» and «Añadir hora» …".
  - **RF-083 · with a time: time picker and «Quitar hora», neither «Sin hora» nor «Añadir hora»:** `src/ui/date-time-field.test.tsx` and `src/ui/date-time-field-android.test.tsx` "RF-083 E-032: with the time %s the field shows …" (each with its table of rows); `tests/app/new-match.time-states.ios.test.tsx` "RF-083 E-032: after «Añadir hora», picking 18:30 shows only «18:30» …".
  - **RF-083 · «Añadir hora» gives 12:00 always, also after «Quitar hora» (D51):** `src/ui/date-time-field-shared.test.ts` "RF-083 E-033: ADDED_TIME is 12:00"; `tests/app/new-match.time-states.ios.test.tsx` "RF-083 E-033: «Añadir hora» after «Quitar hora» with %s chosen before gives 12:00 again …"; `tests/app/new-match.time-states.android.test.tsx` (same title pattern); `tests/app/new-match.time-states.save.test.tsx` "RF-083 E-033: «Añadir hora», 18:30, «Quitar hora», «Añadir hora» again and «Guardar» saves 12:00, not 18:30 (D51)".
  - **RF-083 · Android: «Añadir hora» gives 12:00 at once and opens the dialog at 12:00; «Cancelar» keeps 12:00 (D52):** `tests/app/new-match.time-states.android.test.tsx` "RF-012 RF-083 E-033: «Añadir hora» puts 12:00 in the draft at once and opens the time dialog on 12:00 …" and "RF-083 E-033: «Cancelar» closes the dialog and keeps 12:00 …"; `src/ui/date-time-field-android.test.tsx` "RF-083 E-033: «Añadir hora» calls onTimeChange once with 12:00 …"; `tests/app/new-match.time-states.android.sequences.test.tsx` "RF-083 E-033: opening the time dialog from «Hora» and cancelling it again and again keeps 12:00".
  - **RF-083 · «Quitar hora» goes back to «Sin hora» and «Añadir hora», keeps the date, and the match has no time:** `tests/app/new-match.time-states.ios.test.tsx` "RF-083 E-032 E-033: «Quitar hora» goes back to «Sin hora» …"; `tests/app/new-match.time-states.android.test.tsx` "RF-083 E-032 E-033: «Quitar hora» goes back to «Sin hora» …"; `tests/app/new-match.time-states.ios.sequences.test.tsx` "RF-025 RF-083 E-033: the match created after «Añadir hora» and «Quitar hora» is saved with no time".
  - **RF-083 · the time is saved only with «Guardar» (RF-082), and the time field's state is what «Guardar» saves:** `tests/app/new-match.time-states.save.test.tsx` "RF-025 RF-083 E-033: the opening state, «Añadir hora» → «12:00», «Quitar hora» → the opening state again, then «Guardar» opens the grid and the match has no time"; "RF-083 E-033: «Quitar hora» right after «Añadir hora», with nothing else touched, and «Guardar» saves no time".
  - **E-032 (form half) · «01/03/2026» and «18:30» before clearing, then «Quitar hora» shows «Sin hora» and «Añadir hora», and «Guardar» saves the match with no time:** `tests/app/new-match.date-time.test.tsx` "RF-083 E-032: 1 March 2026 at 18:30 shows «01/03/2026» and «18:30», then «Quitar hora» leaves the date and no time"; `tests/app/new-match.time-states.save.test.tsx` "RF-025 RF-083 E-032: after 18:30 and «Quitar hora» the form shows «01/03/2026», «Sin hora» and «Añadir hora», and «Guardar» saves 2026-03-01 with no time"; `tests/app/new-match.date-time.test.tsx` "RF-025 RF-083 E-032: the match created after «Quitar hora» is saved with its date and no time …"; `tests/app/new-match.date-time-native.test.tsx` "RF-083 E-032: «Quitar hora» after confirming 18:30 leaves no time, the date stays and the match is saved with no time".
  - **E-032 (form half) · «Añadir hora» and «18:30», then «Guardar» saves 2026-03-01 and 18:30:** `tests/app/new-match.time-states.save.test.tsx` "RF-025 RF-083 E-032: 1 March 2026, «Añadir hora» and 18:30, then «Guardar» saves 2026-03-01 and 18:30 and opens the grid".
  - **E-032 · domain (isoDate, isoTime, displayDate, displayTime, no time stays no time):** `src/domain/match-date.test.ts` (RF-083 E-023 E-032 and RF-083 E-032 titles) and `src/domain/match-date.properties.test.ts` (fast-check).
  - **E-033 · the Maestro flow (`e2e/us2-match-and-call-up.yaml`), static checks:** `tests/e2e/us2-flow.time.test.ts`, five tests carrying E-033 (flow name, opening state, 12:00 on iOS, Android closes the dialog with «Aceptar», after «Quitar hora» back to «Sin hora»). **The flow itself was not run** (see below).
  - **Not covered in this change, as the plan says:** the details half of E-032 («Quitar hora» in the match details, then «Guardar») belongs to T072 and T073 (D3), where the details screen is built. Those tasks are not ticked, so the traceability script does not require their IDs yet.
- **Traceability detail:** T089, T090 and T091 are ticked `[x]` in `tasks.md`, so the script requires their IDs and passed ("Traceability OK"). T092 is open and adds nothing yet. The per-criterion mapping above is a manual check of test titles on top of the script.
- **What I could NOT verify:**
  - **Maestro (not run):** `e2e/us2-match-and-call-up.yaml` needs a Release build on the simulator or emulator, which I did not build here. The static tests in `tests/e2e/us2-flow.time.test.ts` only check that the flow contains the steps and IDs; they do not prove that the flow passes on a device. The device test is for the developer (phase 9).
  - **On-device behaviour:** the iPhone symptom (picker always mounted) and the Android dialog flow have only been tested with the doubles of `tests/support/`, not on a real device.
  - **Codex review and Security:** not part of phase 7. Not done here.
- **Verdict (phase 7):** **green** for `npm run verify`, 250 suites and 3,163 tests passing, with the acceptance criteria of RF-083, E-032 (form half) and E-033 each covered by passing tests named with their IDs. The Maestro flow is still to be run before the close (phase 9).

## Codex review · fix/match-time-empty-state (2026-11-18)

Run: `scripts/review.sh specs/001-planificador-v1` at commit `de83c6d` (branch `fix/match-time-empty-state` against `main`), 2026-11-18 09:07. Full output: [codex-review.md](codex-review.md).

| #    | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | File                                  | Severity (Codex) | Status                                                                      |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | ---------------- | --------------------------------------------------------------------------- |
| F-01 | **Keyboard avoidance omits the form's screen offset.** `keyboardVerticalOffset` defaults to zero, so React Native underestimates keyboard overlap: lower controls, such as «Guardar», can stay partly hidden at maximum scroll in short landscape views. Current tests check component structure, not geometry. **Concrete fix:** supply the real top offset (headers and modal positioning), add a keyboard-geometry regression, and verify «Guardar» on an iPhone in landscape. Native verification remains pending. | `src/ui/form-scroll.tsx:23`           | IMPORTANT        | Fixed on `fix/form-keyboard-offset` (2026-11-20); see the last section      |
| F-02 | **Daylight-saving normalisation can make the picker disagree with the saved time.** Under `Europe/Madrid`, choosing 02:30 and then changing the date to 29 March 2026 feeds 03:30 to the picker, while the draft, the displayed text and the saved value keep 02:30. Codex verified this directly. **Concrete fix:** use an independent reference date for the time-only picker and add a DST regression that covers date changes.                                                                                     | `src/ui/date-time-field-shared.ts:26` | MINOR            | Fixed on `fix/picker-dst-drift` (2026-11-21); see the last section          |
| F-03 | **Shared-store updates still run during render (existing M-01).** The `useState` initialiser of the team edit screen calls `openTeam()`, which publishes Zustand updates while rendering and triggers React's cross-component update warning. The new-player route and `useOpenTeam()` repeat the pattern. **Concrete fix:** initialise through the existing focus effects, guard rendering by team ownership, and assert that navigation emits no React warnings.                                                     | `src/app/teams/[teamId]/edit.tsx:19`  | MINOR            | Fixed on `fix/team-forms-render-updates` (2026-11-21); see the last section |

Codex's category results: RF/E implementation and scope (only F-01 and F-02; D3 remains deferred, no unrelated additions found), constitution, layers, conventions and glossary (only F-03), test integrity (no unapproved deletion, skipping or weakening; coverage gaps noted under F-01 and F-02), security (no new findings: parameterised queries, no application network calls or player-data logging, documented dependencies and permissions), explanation accuracy (the form-reachability assurances overstate F-01), simplicity, clarity and efficiency (only F-03).

Codex's validation: types, lint, source formatting, traceability, focused or skipped-test detection and Gitleaks passed. With Jest cache writes suppressed in memory, **2,930 tests passed**; **233 tests across 16 suites were blocked by temporary-file permissions**. Codex did not confirm full verification, coverage, mutation testing, fresh dependency scans or native behaviour. Maestro, D3 and the documented device checks remain pending, so this review does not establish full-spec completion.

**Verdict as stated by Codex:** 0 BLOCKING, 1 IMPORTANT (F-01), 2 MINOR (F-02, F-03). No blocking finding is open, so the phase 8 gate is met. F-01 must be fixed, or the developer must accept recording it as pending, before the close. **Decision (Fernando, 2026-11-18, chat):** F-01 «Pendiente, rama fix/ (Recomendado)»: recorded as pending and fixed on its own `fix/` branch after checking «Guardar» on an iPhone in landscape; F-02 and F-03 «Pendientes (Recomendado)»: recorded as pending (F-03 is M-01 and gets its own `fix/` branch). All three are in code this branch does not change. Open for the orchestrator: the 233 tests blocked by permissions in Codex's run were not exercised by that review, although phase 7 ran them green in `npm run verify`.

## Maestro run on the iOS simulators · fix/maestro-ios-flows (2026-11-20)

First real run of the six Maestro flows (T036, T048, T056, T060). Flows at commit `59f1bb7`, form `small-change-maestro-ios-flows.md` (approved by Fernando, 2026-11-20).

- **Tools:** Maestro 2.12.1; iPhone 17 (`26CB0B49-2377-485C-A49E-798122576A27`) and iPad Pro 11-inch (M5) (`9507BB90-40DB-4B28-987F-5409E82EA72D`), both on iOS 27.2.
- **Build:** the app already installed on the two simulators, bundle `com.fernando.planificadorperiodos`. Whether it was a Release or a Debug build was not recorded in this session, and the simulators were shut down afterwards, so it cannot be read back now. Treat the run as a simulator run, not as a Release-build check.

| Flow                    | Device                      | Result                                                            |
| ----------------------- | --------------------------- | ----------------------------------------------------------------- |
| `us1-teams-and-players` | iPhone 17, portrait         | passes, no failed step                                            |
| `us1-form-interruption` | iPhone 17, portrait         | passes, no failed step                                            |
| `us2-match-and-call-up` | iPhone 17, portrait         | passes, 274 steps completed (the last run, after the final edits) |
| `us3-planning`          | iPhone 17, portrait         | passes, no failed step                                            |
| `us3-interruption`      | iPhone 17, portrait         | passes, no failed step                                            |
| `us4-warnings`          | iPad Pro 11-inch, landscape | passes, no failed step                                            |

`us1-*`, `us3-*` and `us4-warnings` were last run before the final edits of `us2-match-and-call-up.yaml`; those edits touch only that flow and its static tests.

**Verification:** `npm run verify` on `59f1bb7`: "All checks passed", exit code 0 (types, lint, formatting, static tests, Expo Doctor, dependency scan, secrets, static analysis). Mutation testing did not run: nothing in `src/domain/` changed. `osv-scanner` warns that two exceptions in `osv-scanner.toml` are unused (`GHSA-gcqx-w48m-w2h4`, `GHSA-fc5q-39xc-vjpf`); not part of this change.

**What this run does NOT cover:**

- Android: no flow was run on an emulator, so the Android «Aceptar» tap and the pencil icon of the team screen are unverified.
- On iOS the time of the match form is only checked up to «12:00» (decision of Fernando, 2026-11-20): the wheels are not in Maestro's view and choosing 18:30 by position was not repeatable.
- iPad in portrait, iPhone in landscape, and a Release build on a real device.
- T057 and the iPad 100 ms measurement (device checks by hand).

**Findings about the app, outside this change** (to be handled in their own branches):

1. On iOS the strip under the navigation header takes no touches, and the first «Quitar de la convocatoria» button of the call-up sits half inside it: a tap in its middle was lost in four runs.
2. On the match form in portrait the number keyboard covers the fields below and «Guardar»; the form does not scroll to avoid it (related to F-01 of the Codex review of 2026-11-18, `keyboardVerticalOffset` in `src/ui/form-scroll.tsx`).

**Tasks:** T036, T048, T056 and T060 stay unticked until the Android runs are recorded; T057 and T061 stay unticked too.

## Codex review · fix/maestro-ios-flows (2026-11-20)

Run: `scripts/review.sh specs/001-planificador-v1 origin/main` at commit `7a5a4fe` (the local `main` was behind `origin/main`). Full output: [codex-review.md](codex-review.md), which replaces the previous one; the review of 2026-11-18 stays in this file and in git history.

**Verdict as stated by Codex:** 0 BLOCKING, 1 IMPORTANT, 0 MINOR. No blocking finding, so the phase 8 gate is met.

| #   | Finding                                                                                                                                                                   | Decision                                                                                                                                                                  |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | **IMPORTANT. The verification and Maestro results claimed in the form are not in `review.md`, and `summary.md` and the task reports still say the flows were never run.** | Fixed in this branch: the section above records the run; `summary.md` and the "Pending" lines of T036, T048, T056, T060 and T091 say what ran on iOS and what is pending. |

Codex's other category results: no new scope violation, no constitution, layer or glossary finding, no test deleted or skipped (the reduced iOS time coverage is documented as approved), no security finding. Codex did not independently confirm the full verification or the simulator runs, and notes that static flow checks cannot prove native behaviour.

## Verification and Codex review · fix/form-keyboard-offset, F-01 (2026-11-20)

Form: `small-change-form-keyboard-offset.md` (approved by Fernando, 2026-11-20). Fix at commit `c5f5df4`: `src/ui/form-scroll.tsx` and `tests/app/form-scroll.keyboard.test.tsx`. This fixes F-01 of the Codex review of 2026-11-18, which was recorded as pending above.

**Verification:** `npm run verify` on `c5f5df4`: 251 suites, 3168 tests, "All checks passed", exit code 0. Mutation testing did not run: nothing in `src/domain/` changed. `osv-scanner` still warns about the two unused exceptions (`GHSA-gcqx-w48m-w2h4`, `GHSA-fc5q-39xc-vjpf`); not part of this change.

**Tests:** the three tests of `tests/app/form-scroll.keyboard.test.tsx` failed before the change for the right reasons (`automaticallyAdjustKeyboardInsets` undefined and `behavior` "padding" on iOS) and pass after it. The structure tests of RF-076 (`form-scroll.components.test.tsx`, `form-scroll.routes.test.tsx`) still pass. They check the configuration of the component, not the geometry of a real keyboard.

**Simulator (the real proof):** the Release build (embedded `main.jsbundle`) on an iPhone 17, iOS 27.2, with the on-screen keyboard shown.

- Portrait, new-match form: focusing «Notas» scrolls the form so the field and its text sit above the keyboard, and «Guardar» is reachable by scrolling. Before the change the form stayed at the top and «Visitante», the score, «Notas» and «Guardar» were under the keyboard.
- Landscape: the focused field stays above the keyboard and the form scrolls down to «Guardar».
- Known edge case: rotating the device with the keyboard open does not scroll again until another field gets the focus.

**What this does NOT cover:** Android (no emulator; its `KeyboardAvoidingView` with `behavior="height"` is unchanged), the iPad, a real device, and the team and player forms (they share the component and were not opened on the simulator).

**Codex run:** `scripts/review.sh specs/001-planificador-v1 origin/main` on `c5f5df4`. Full output: [codex-review.md](codex-review.md), which replaces the previous one. A first run hung for over an hour because `codex exec` waited for standard input when started in the background; it was stopped and run again with the input closed (`< /dev/null`).

**Verdict as stated by Codex:** 0 BLOCKING, 1 IMPORTANT, 0 MINOR. No blocking finding, so the phase 8 gate is met.

| #   | Finding                                                                                                                                                                            | Decision                                                                                                                                                  |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | **IMPORTANT. The verification and simulator results are not in `review.md`, the form still says the simulator check is "to be run" and `summary.md` still lists F-01 as pending.** | Fixed in this branch: this section records them, the form says it passed, and `summary.md` has the after explanation and no longer lists F-01 as pending. |

Codex's other category results: no scope violation, no constitution, layer or glossary finding, no test deleted, skipped or weakened (the new tests fail against the previous component), no security finding, no simplicity finding. Codex notes that the tests check configuration, not native geometry (covered by the simulator check above). Eight existing route tests failed in Codex's read-only run with both versions of the component; the full `npm run verify` here passes all 3168 tests, so this is a limit of its sandbox. Codex did not independently confirm the full verification or the simulator behaviour.

## Maestro run on Android · fix/maestro-android-flows (2026-11-21)

First run of the Maestro flows on Android. Form `small-change-maestro-android-flows.md` (approved by Fernando, 2026-11-20). Flows at commit `c4e983f`.

- **Tools:** Maestro 2.12.1; Android emulator `Medium_Phone_API_37.0` (Android 17, arm64, 1080x2400, device language English). The data partition of that emulator was reduced from 10 G to 4 G to fit the free disk (backup `config.ini.bak` in its folder). For iOS: the iPhone 17 of the earlier run.
- **Build:** Release APK, `expo prebuild` and `./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a` on `origin/main` at `bcbcd43` (the merge of PR 10), installed on the emulator with the animations off.

| Flow                    | Android phone emulator                                    | iPhone 17 simulator                   |
| ----------------------- | --------------------------------------------------------- | ------------------------------------- |
| `us1-teams-and-players` | passes                                                    | passes                                |
| `us1-form-interruption` | passes (flow unchanged since the first run)               | passes (run of 2026-11-20, unchanged) |
| `us2-match-and-call-up` | stops at the score field (F-A1); date and time steps work | passes                                |
| `us3-planning`          | stops after removing the last overtime (F-A2)             | not run again (flow unchanged)        |
| `us3-interruption`      | passes                                                    | passes                                |
| `us4-warnings`          | not run: tablet flow, no Android tablet emulator          | not run again (flow unchanged)        |

On the first Android run only `us1-form-interruption` passed. The flow problems were fixed in this branch (see `summary.md`).

**Verification:** `npm run verify` on the flows commit: 251 suites, 3169 tests, "All checks passed". Mutation testing did not run: nothing in `src/domain/` changed.

**Findings about the app, outside this change** (their own branches):

- **F-A1 · IMPORTANT · Android keyboard covers the focused field.** Match form: after `scrollUntilVisible` of «Notas», a tap on «Notas» or on a score field opens the keyboard and the form does not scroll: the field and what is typed are under the keyboard (screenshot checked; typed «hola notas» in «Notas» and it is not visible). This is the problem of F-01 (fixed in PR 10 only for iOS: `automaticallyAdjustKeyboardInsets` is iOS only and Android keeps `behavior="height"`). RF-076. **Fixed on `fix/android-keyboard-offset` (2026-11-21); see the last section.**
- **F-A2 · IMPORTANT · Android grid stuck after removing the last overtime.** A mark in PR1 scrolls the grid sideways; removing the overtime leaves it scrolled, so P1 and P2 are behind the name column and a swipe does not bring them back. The cells are in the accessibility tree but off screen. RF-042, RF-057. **Fixed on `fix/android-grid-scroll` (2026-11-21); see the last section.**
- **F-A3 · MINOR · Android link lost right after the launch.** `launchApp` then `openLink` of `planificadorperiodos://matches/99` ends on the list of teams, with no «No se ha encontrado». The same link as the launch intent (`am start` on a stopped app) or to a running app works. **Accepted as a limit on 2026-11-21 (decision of Fernando, chat), not fixed:** measured on the Android 17 emulator with the same link after `monkey` launched the app, the link is lost when it arrives 0.3 s after the launch and handled when it arrives 0.8, 1.5, 2.5 or 4 s after. While the database opens, `RootLayout` returns nothing (`src/app/_layout.tsx`), so no navigator is mounted and the navigation of a link that arrives in that fraction of a second has nowhere to go; a link that is the launch itself, or one sent to a running app, works. A coach would have to tap a link in under a second from opening the app. Fixing it would mean keeping the links that arrive while the database opens and replaying them afterwards, a change of navigation with the risk of navigating twice when the link is the launch itself; it is not worth it for this window. The Maestro flow `us3-interruption` waits for the list of teams before each link for that reason.
- Also seen: on a phone the warning strip is bounded and shows only its first banner (known, RF-080), which is why `us4-warnings` needs a tablet.

**What this run does NOT cover:** `us4-warnings` on Android, Android in landscape, a real Android device, other Android versions, a device in Spanish (the date dialog showed English names), and the iPad. `us3-planning` and `us2-match-and-call-up` cannot finish on Android until F-A2 and F-A1 are fixed.

**Tasks:** T036 is ticked (both of its flows pass on iOS and Android). T048, T056 and T060 stay unticked.

## Codex review · fix/maestro-android-flows (2026-11-21)

Run: `scripts/review.sh specs/001-planificador-v1 origin/main` at commit `6dad746`. Full output: [codex-review.md](codex-review.md), which replaces the previous one.

**Verdict as stated by Codex:** 0 BLOCKING, 1 IMPORTANT, 1 MINOR. No blocking finding, so the phase 8 gate is met.

| #   | Finding                                                                                                                                                                          | Decision                                                                                                                                                                                                                                                                                                                                                                               |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **IMPORTANT. The Spanish Android date selector cannot match:** the flow taps `mes anterior`, but Material3 exposes «Cambiar al mes anterior» and Maestro matches the whole text. | Fixed in this branch: the selector is `(?i)change to previous month\|cambiar al mes anterior` in the flow and in `NATIVE_PICKER_TEXTS`, and a new test matches every native label (previous month, March 1, 18 hours, 30 minutes) in English and Spanish against the whole text; it fails with the old selector. Not run on a Spanish-configured Android (the emulator is in English). |
| 2   | **MINOR. `summary.md` says T037 to T060 stay unticked and line 333 still describes T036 as unticked.**                                                                           | Fixed in this branch: the Maestro tasks are listed explicitly (T036 ticked, T048, T056 and T060 not).                                                                                                                                                                                                                                                                                  |

Codex's other category results: no scope violation, no constitution, layer or glossary finding, no test deleted or skipped, no security finding, no simplicity finding. Codex did not rerun Maestro or the full verification.

## Verification and Codex review · fix/android-keyboard-offset, F-A1 (2026-11-21)

Form: `small-change-form-android-keyboard.md` (approved by Fernando, 2026-11-21). Fix at commit `937b497`: `src/ui/form-scroll.tsx` and `tests/app/form-scroll.keyboard.test.tsx`. This fixes F-A1 of the Maestro run on Android (section above) and the Android half of F-01.

**Verification:** `npm run verify` on `937b497`: 251 suites, 3176 tests, "20/20 checks passed", "All checks passed", exit code 0. A first run had one failed check, the React Native Directory check of Expo Doctor ("unexpected server response", a network answer); `npx expo-doctor` passed straight after and so did the full run again. Mutation testing did not run: nothing in `src/domain/` changed.

**Tests:** six new tests in `tests/app/form-scroll.keyboard.test.tsx`. Three failed before the change for the right reasons (no scroll when the focused field is under the keyboard, no scroll with an existing offset, the keyboard listener not removed on unmount) and pass after it; the other three (a field already above the keyboard, no field focused, iOS) pass before and after, to keep those cases as they were. They give the form a keyboard event and a focused field at a chosen height: they check the scroll it asks for, not a real keyboard.

**Emulator (the real proof):** Android 17 emulator `Medium_Phone_API_37.0`, 1080x2400, Release build (arm64) of the fix, Gboard.

- Portrait, new-match form: scrolling to «Notas» and tapping it opens the keyboard and the form scrolls so that the field and its text («hola notas») sit above it. Before the change the form did not move and the field was under the keyboard (reproduced on 2026-11-21).
- `us2-match-and-call-up` on Android now goes past the score fields: it taps «Local», «Visitante» and both score fields (number keyboard), moves from one to another with the keyboard open, scrolls down to «Guardar» and taps it (the message «Escribe los dos resultados o ninguno.» shows), and goes on until it types the notes. It stops there, at the 500-character notes (see below).
- Landscape: «Notas» and what is typed are visible, in the keyboard's own full-screen editor (Android shows it for a text field in landscape; the form is not visible behind it).

**What this does NOT cover:** reaching «Guardar» in landscape; the Android tablet; a real Android device; other Android versions; a keyboard other than Gboard; the team and player forms (they share the component and were not opened).

**Found along the way (not part of this change):** `us2-match-and-call-up` on Android now stops when it types the 500-character notes: `inputText` took about 0.6 s per character on the emulator and Maestro gave up after 120 s (`DEADLINE_EXCEEDED`, "Device server died during inputText"). It is a limit of the flow on Android, not of the app. The flow needs the text in chunks or another way to fill the field. It stays open for its own branch.

**Codex run:** `scripts/review.sh specs/001-planificador-v1 origin/main` on `937b497`. Full output: [codex-review.md](codex-review.md), which replaces the previous one.

**Verdict as stated by Codex:** 0 BLOCKING, 1 IMPORTANT, 0 MINOR. No blocking finding, so the phase 8 gate is met.

| #   | Finding                                                                                                                        | Decision                                                                                                                                                                                                                                 |
| --- | ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **IMPORTANT. The verification and the emulator results are not in `review.md`, and `summary.md` still lists F-A1 as pending.** | Fixed in this branch: this section records them (portrait, landscape, changing fields with the keyboard open, reaching «Guardar») and `summary.md` has the after explanation. Reaching «Guardar» in landscape is the one check not done. |

Codex's other category results: no scope, constitution, layer or glossary finding, no test deleted, skipped or weakened (three new tests fail against the previous component), no security finding, no simplicity finding. Codex did not independently confirm the full verification or the native behaviour.

## Verification and Codex review · fix/android-grid-scroll, F-A2 (2026-11-21)

Form: `small-change-form-android-grid-scroll.md` (approved by Fernando, 2026-11-21). Fix at commit `2d9888f`: `src/ui/grid/match-grid.tsx` and `src/ui/grid/match-grid.offset.test.tsx`. This fixes F-A2 of the Maestro run on Android.

**Verification:** `npm run verify` on `2d9888f`: 3182 tests, "20/20 checks passed", "All checks passed", exit code 0. Mutation testing did not run: nothing in `src/domain/` changed. The lint rule of 60 lines per function made `HeaderRow` a separate component in `match-grid.tsx`; its output is unchanged.

**Tests:** six new tests in `src/ui/grid/match-grid.offset.test.tsx`. Two failed before the change for the right reasons (no scroll back when every overtime is removed from the right end, none when one of three is removed) and pass after it. The other four pass before and after, to keep those cases as they were: an offset still in range does not move, a grid never scrolled does not scroll, adding an overtime does not move it, and nothing happens before the container has measured its size. They give the grid a scroll event and a measured viewport (411 pt wide) and read the `scrollTo` it asks for: they do not prove real scroll geometry.

**Android emulator (the real proof):** Android 17 emulator `Medium_Phone_API_37.0`, Release build (arm64) of the fix.

- Before the change (reproduced twice on 2026-11-21): after removing the overtimes the grid showed P3 to P6 about 220 px to the left of where they belong, and `us3-planning` stopped at «Ana, P1: casilla vacía».
- After: `us3-planning` passes to the end (208 steps, no failed step), including the overtimes, the confirmation with marks, the tap on «Ana, P1: casilla vacía» that stopped it and the rest of the journey.

**iPhone 17 simulator (iOS 27.2):** `us3-planning` passes (204 steps). That run used the app **built before this change** (the Release build of 2026-11-20), where the problem does not occur, so it shows that the flow still passes on iOS and nothing more. **The changed grid code has not been tested on iOS**: a new iOS build did not fit in the free disk. It does nothing when the offset is in range, which is the case on iOS, but that is reasoning and not a test.

**What this does NOT cover:** the changed code on iOS, the Android tablet, a real Android device, landscape, and the whole of `us3-planning` on a build of both platforms from the same commit.

**Codex run:** `scripts/review.sh specs/001-planificador-v1 origin/main` on `2d9888f`. Full output: [codex-review.md](codex-review.md), which replaces the previous one.

**Verdict as stated by Codex:** 0 BLOCKING, 1 IMPORTANT, 0 MINOR. No blocking finding, so the phase 8 gate is met.

| #   | Finding                                                                                                                                                                                                                  | Decision                                                                                                                                                                                                                                                                                                                            |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **IMPORTANT. The verification records are missing, the form claimed an iOS recheck although the iPhone ran the build from before the change, and `summary.md`, `review.md` and `tasks.md` still describe F-A2 as open.** | Fixed in this branch: this section records the verification, the builds and the Maestro results; the form now says the iOS run used the previous build and that the changed code is not verified on iOS; `summary.md` has the after explanation; F-A2 and T056 are updated, and T056 is ticked (both flows pass on both platforms). |

Codex's other category results: no scope, constitution, layer or glossary finding, no test deleted, skipped or weakened, no security finding, no simplicity finding. Codex could not run Jest (its environment cannot write the cache), and did not confirm the full verification or the native behaviour.

**Tasks:** T056 is ticked. T048 and T060 stay unticked.

## Maestro `us2` on Android, F-A4 and Codex review · fix/maestro-us2-android-notes (2026-11-21)

Forms: `small-change-maestro-us2-android-notes.md` and `small-change-form-phone-strip-portrait.md` (both approved by Fernando, 2026-11-21). Commits: flow and tests `700e83a`, the strip `3402c24`, and the follow-up of the Codex review of this section.

**What changed in the app (F-A4).** `src/ui/grid/tablet-budget.ts` and `src/ui/warnings/warning-strip.tsx`: the warning strip of a phone in portrait is bounded at 220 pt (`PHONE_PORTRAIT_STRIP_MAX_HEIGHT`) instead of the 60 pt of a landscape phone, so the two banners are in view. Landscape phones (60) and tablets (80) are unchanged. Found when `us2-match-and-call-up` stopped at «Convocatoria fuera del rango» on an Android phone: the strip showed about one line of the first banner.

**The number.** The form was approved with 160 pt. The Codex review (finding 1 below) noted that two banners with their padding and margins do not fit in 160, and measuring on the emulator confirmed it: with 160 the second banner was cut. With 220, both banners are fully in view on the Android 17 emulator at 411 pt wide (two lines each, and the first legend line below) and at 375 pt wide (`wm size 984x2160`, the first banner on three lines, both banners complete, the legend line cut). The form records the change of number.

**Flow changes (T048).** `e2e/us2-match-and-call-up.yaml`: the 501 characters of the notes in three pieces of 167 (Maestro gives each command 120 s; typing took 0.18 to 0.6 s per character); on Android one swipe before the call-up taps; the number-keyboard subflow centres the «Local» label on Android before tapping it (`hideKeyboard` there leaves the form when the keyboard is already closed, which was seen); the flow scrolls to the banner and to the last row of the 13-player grid instead of asserting them where they are. Static tests: `typedRuns` and `typedTexts` in `tests/support/us2-flow.ts` read the notes as the join of consecutive steps, and `tests/e2e/us2-flow.typing.test.ts` requires at least two pieces of at most 170 characters (it fails with one step of 501).

**Tests.** `tests/app/match-screen.phone-portrait.test.tsx`: eight tests for the strip (the bound in portrait, when it scrolls, the grid keeps a header row and two rows on a 360 × 640 phone, landscape and tablet bounds unchanged); five failed before the change.

**Verification:** `npm run verify` on `3402c24`: 3190 tests, "20/20 checks passed", "All checks passed", exit code 0. It was run again after the follow-up (see the commit of this section). Mutation testing did not run: nothing in `src/domain/` changed.

**Maestro results (Android 17 phone emulator, Release build of the final code; iPhone 17 simulator).**

| Flow                    | Android phone emulator                 | iPhone 17 simulator                                  |
| ----------------------- | -------------------------------------- | ---------------------------------------------------- |
| `us2-match-and-call-up` | passes, 292 steps                      | passes, 284 steps (app built before the F-A4 change) |
| `us3-planning`          | passes, 208 steps                      | passes, 204 steps (run on 2026-11-21, before F-A4)   |
| `us3-interruption`      | passes, 100 steps (with the 160 build) | passes (run on 2026-11-20)                           |

`us3-interruption` on Android was last run with the 160 pt build, not the 220 pt one; the flow does not read the banners. Two runs of `us3-*` on the first try did not start: Maestro's driver did not come up on a freshly booted emulator ("System UI isn't responding" dialog, dismissed with «Wait»).

**What this does NOT cover:** the F-A4 change itself on iOS (the iPhone simulator has the build from before it); `us4-warnings` on Android (a tablet flow); a real phone; scaled-up system fonts (the banners may need scrolling); the Android tablet; a Spanish-configured device.

**Codex run:** `scripts/review.sh specs/001-planificador-v1 origin/main` on `3402c24`. Full output: [codex-review.md](codex-review.md), which replaces the previous one.

**Verdict as stated by Codex:** 0 BLOCKING, 2 IMPORTANT, 1 MINOR. No blocking finding, so the phase 8 gate is met.

| #   | Finding                                                                                                                                                                                                                                                | Decision                                                                                                                                                                                                                                                                                            |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **IMPORTANT. The portrait height budget underestimates the banners:** each banner takes 32 pt of margins and 24 pt of padding, so 160 leaves 48 pt for the wrapped texts; the tests inject a 150 pt measurement and do not show that both banners fit. | Fixed in this branch: the bound is 220 pt, with the budget in the comment of the constant (about 175 at 411 pt wide and 215 at 375 pt wide). Checked on the emulator at both widths. Jest has no layout engine, so the tests still read the bound; the emulator check is the proof of the geometry. |
| 2   | **IMPORTANT. Current verification and completion records are missing.**                                                                                                                                                                                | Fixed in this branch: this section, `summary.md` (after explanation) and T048 (ticked).                                                                                                                                                                                                             |
| 3   | **MINOR. The static test does not protect the notes chunking:** Codex replaced the three pieces by one 501-character step and the 19 US2 tests still passed.                                                                                           | Fixed in this branch: `tests/e2e/us2-flow.typing.test.ts` fails in that case (checked by making the same replacement).                                                                                                                                                                              |

Codex's other category results: no scope, constitution, layer or glossary finding, no test deleted or skipped, no security finding, no simplicity finding. Codex could not run the screen tests in its environment and did not confirm the full verification or the native behaviour.

**Tasks:** T048 is ticked (the flow passes on both platforms). T060 stays unticked.

## Verification and Codex review · fix/team-forms-render-updates, F-03 (2026-11-21)

Form: `small-change-form-team-forms-render-updates.md` (approved by Fernando, 2026-11-21). Fix at commit `723f84c`: `src/ui/use-open-route-team.ts` (new), the three routes under `src/app/teams/[teamId]/` and `tests/app/team-forms.render-updates.test.tsx`. This fixes F-03 of the Codex review of 2026-11-18 (M-01 of 2026-11-17).

**Verification:** `npm run verify` on `723f84c`: all tests green (981 tests in the `tests/app` and `src/ui` suites; the full run passed too), "20/20 checks passed", "All checks passed", exit code 0. Mutation testing did not run: nothing in `src/domain/` changed.

**Tests:** five new tests in `tests/app/team-forms.render-updates.test.tsx`. Three failed before the change with the real warning «Cannot update a component (`TeamScreen`) while rendering a different component» (the edit form and the new-player form of the same team opened over the team screen, and a second team's screen over the first) and pass after it. The other two (the edit form of another team shows that team's data; an unknown team shows the not-found text) pass before and after. A first version of the hook skipped the fresh read of the team on the first focus of a form, and an existing test caught it («a team deleted after it was edited once shows the not-found message the next time the route opens», `edit-team.form.test.tsx`): the forms now read the team afresh on their first focus and, later, only when the store holds another team.

**Android emulator:** Android 17 emulator `Medium_Phone_API_37.0`, Release build (arm64) of the fix: `us1-teams-and-players` (132 steps) and `us1-form-interruption` (66 steps) pass; they open the team screen, the edit form and the new-player form.

**What this does NOT cover:** iOS (neither a simulator nor a device ran the change), a real Android device, and the empty first frame of each route on a slow device (it lasts until the focus effect runs).

**Codex run:** `scripts/review.sh specs/001-planificador-v1 origin/main` on `723f84c`. Full output: [codex-review.md](codex-review.md), which replaces the previous one.

**Verdict as stated by Codex:** 0 BLOCKING, 1 IMPORTANT, 0 MINOR. No blocking finding, so the phase 8 gate is met.

| #   | Finding                                                                                                                                                                                                               | Decision                                                                                                                                                                                                                                      |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **IMPORTANT. Verification records and the after explanation are missing; `summary.md` still teaches that `openTeam` runs before the first render and lists F-03 as pending; T081 describes the removed initialiser.** | Fixed in this branch: this section; `summary.md` has the after explanation and the corrected teaching paragraph, and F-03 is no longer pending; T081 says the initialiser is gone. The unverified checks (iOS, real device) are listed above. |

Codex's other category results: no scope, constitution, layer or glossary finding, no test deleted, skipped or weakened, no security finding, no simplicity finding. Codex could not run Jest in its environment and did not confirm the full verification or the native behaviour.

## Security and verification · fix/osv-unused-exceptions (2026-11-21)

Form: `small-change-form-osv-unused-exceptions.md` (approved by Fernando, 2026-11-21). Change at commit `bf2c2fe`: two `[[IgnoredVulns]]` entries and two header lines of `osv-scanner.toml`. Nothing else.

**Verification:** `npm run verify` on `bf2c2fe`: "20/20 checks passed", "All checks passed", exit code 0, and the osv-scanner step no longer prints «osv-scanner.toml has unused ignores» (it did on the earlier runs, for exactly these two ids). Tests and mutation testing are not affected: no code changed.

**Security (role run by a subagent, read-only):** no findings, all five checks run.

1. Both advisories are withdrawn (`https://api.osv.dev/v1/vulns/<id>`): `GHSA-gcqx-w48m-w2h4` (deepmerge) on 2026-11-16 and `GHSA-fc5q-39xc-vjpf` (picomatch) on 2026-11-18, both «Withdrawn Advisory».
2. `osv-scanner scan source --lockfile=package-lock.json` scanned 1279 packages and ended with «No issues found», with no unused-ignores warning.
3. The remaining seven exceptions (glob, minimatch, four of `qs`, esbuild) each have a reason, an approval and an expiry of at most 90 days from it (2027-02-08 for the ones approved on 2026-11-10, 90 days; 2027-02-10 for esbuild, approved on 2026-11-13, 89 days), and all seven are still used by the scan.
4. `scripts/check-npm-audit.mjs` has no hard-coded id: it reads the `[[IgnoredVulns]]` entries at run time. Run as `scripts/verify.sh` runs it: «npm audit: no unapproved high or critical advisories», exit 0.
5. Outside `specs/` nothing mentions the two ids; in `specs/` they appear only as history (the expo-sdk58 patches form, `000-puesta-en-marcha/review.md`, earlier sections of this file).

The change only removes exceptions, so it can only make the scan stricter: if an advisory for the same package comes back with a new id, the scan fails until it is looked at.

**Minor note, not part of this change:** `osv-scanner.toml` still uses `ignoreUntil`, which osv-scanner reports as deprecated in favour of `effectiveUntil`. Migrating it is a separate small change, and `scripts/check-npm-audit.mjs` (line 20) reads `ignoreUntil`, so the script would change with it. Recorded as pending.

## Codex review · fix/osv-unused-exceptions (2026-11-21)

Run: `scripts/review.sh specs/001-planificador-v1 origin/main` at commit `61e5afc`. Full output: [codex-review.md](codex-review.md), which replaces the previous one.

**Verdict as stated by Codex:** no BLOCKING, IMPORTANT or MINOR findings. Its checks: exactly two exceptions removed, the seven kept unchanged with approval, reason and an expiry within 90 days, ten direct checks of the audit filter confirming that the removed ids are rejected, TOML validation, TypeScript, lint, formatting and traceability.

**What Codex did not confirm:** its own OSV check failed because its environment could not resolve `api.osv.dev` (no network), so the withdrawal of the two advisories and the clean scan were not independently confirmed by Codex. They were read from the API and from the scan by the orchestrator and by the Security role (section above), which did have network. Codex also did not rerun the full verification.

## Verification and Codex review · fix/picker-dst-drift, F-02 (2026-11-21)

Form: `small-change-form-picker-dst-drift.md` (approved by Fernando, 2026-11-21). Fix at commit `21566a4`: `src/ui/date-time-field-shared.ts` (new `toLocalTime`), `src/ui/date-time-field.tsx`, `src/ui/date-time-field-android.tsx`, and the tests (reworked after the Codex review, see below). This fixes F-02 of the Codex review of 2026-11-18.

**Verification:** `npm run verify` on `21566a4`, and again after the rework of the tests with the host in UTC: "20/20 checks passed", "All checks passed", exit code 0. Mutation testing did not run: nothing in `src/domain/` changed.

**Tests.** The first version set `process.env.TZ` inside the tests; the Codex review showed that this does not change the zone `Date` uses in Jest (the tests passed only because this machine is in Spain) and that the date-change test never changed the date. Fixed: `tests/setup/time-zone.js` is a Jest `globalSetup` that sets `TZ=Europe/Madrid` for the whole suite (checked with the host in UTC: the full `npm run verify` passes with `TZ=UTC`, 3211 tests), `src/ui/date-time-field.dst.test.tsx` drives the field through a parent that keeps the draft (nine tests, iOS and Android), and `src/ui/date-time-field.zones.test.ts` runs the real helpers in five child Node processes started with `TZ` set (Europe/Madrid, America/New_York, Australia/Sydney, Australia/Lord_Howe, UTC), reads back the zone each used and checks that every time from 00:00 to 23:59 comes back unchanged. With the old conversion put back in memory, the six tests about the picker fail (the three of the date picker and of the helper pass, as they should) and with the fix all pass. Five older assertions pinned the match's day inside the time picker's value (`[2026, 11, 11, 12, 0]`); the change removes exactly that, so they now compare only the time of day (`[12, 0]`), as the form said. 992 tests of `src/ui` and `tests/app` passed on the first version, 3211 in the whole suite after the fix.

**Android emulator (the real proof):** Android 17 emulator `Medium_Phone_API_37.0` in the time zone `Europe/Madrid`, Release build (arm64), new-match form: «Fecha» to 29 March 2026, «Añadir hora», the dial on 2 and 30, «Aceptar». Before the change (build of the F-03 branch) the field shows **03:30**: the dialog moved the chosen 02:30 to the next valid time, so the saved value was wrong too, which is worse than the picker only disagreeing with the text. After the change the field shows **02:30** and reopening the dialog shows 02:30.

**What this does NOT cover:** iOS (neither a simulator nor a device ran the change; the inline picker gets the same `toLocalTime`), a real phone, and time zones outside the five of the tests. The reference day 15 January 2001 has no clock change in any zone in use; that is reasoning, not a test of every zone.

**Codex run:** `scripts/review.sh specs/001-planificador-v1 origin/main` on the commit that follows; its output is in [codex-review.md](codex-review.md) and its verdict is recorded below.

**Codex runs of this branch.** First run, on `4f1d199`: 1 BLOCKING (the time-zone tests assigned `process.env.TZ` inside Jest, which does not change the zone `Date` uses, so they only passed in a machine in Spain and failed with the host in UTC) and 1 IMPORTANT (the date-change test never changed the component's date), both fixed in `0c97c20` as described under «Tests». Second run, on `0c97c20`: **no BLOCKING or IMPORTANT finding, one MINOR** (the table of tests in `summary.md` described the first version: eleven tests, eight failing); fixed in this branch. Codex confirmed that the 15 new tests pass and that putting the old conversion back makes six of them fail. Full output of the second run: [codex-review.md](codex-review.md). Codex could not run the whole suite or the CI; both pass in this repository (`npm run verify` with the host in UTC: 3211 tests, "All checks passed").

## Maestro on iOS with the Release build of `main` · docs/ios-verification-2026-11-21 (2026-11-21)

The changes of 2026-11-21 (F-A2 the grid after the last overtime, F-A4 the warning strip of a phone in portrait, F-03 the team screens, F-02 the time picker) had been tested on an Android emulator only, and each pull request listed iOS as not tested. This run closes that gap for what Maestro can see.

- **Build:** `npx expo run:ios --configuration Release --device <iPhone 17> --no-bundler` on `main` at `3fc01a7` (the merge of the pull request of F-02, so it contains F-01 to F-04 and the Android fixes; the only later merge is documentation). The same `.app` was installed on the iPad simulator.
- **Tools:** Maestro 2.12.1; iPhone 17 (`26CB0B49-2377-485C-A49E-798122576A27`) and iPad Pro 11-inch (M5) (`9507BB90-40DB-4B28-987F-5409E82EA72D`, rotated to landscape), both on iOS 27.2.

| Flow                    | Device                      | Result            |
| ----------------------- | --------------------------- | ----------------- |
| `us1-teams-and-players` | iPhone 17, portrait         | passes, 124 steps |
| `us1-form-interruption` | iPhone 17, portrait         | passes, 64 steps  |
| `us2-match-and-call-up` | iPhone 17, portrait         | passes, 284 steps |
| `us3-planning`          | iPhone 17, portrait         | passes, 204 steps |
| `us3-interruption`      | iPhone 17, portrait         | passes, 100 steps |
| `us4-warnings`          | iPad Pro 11-inch, landscape | passes, 357 steps |

What these runs show for each change on iOS: the team screen, the edit-team and new-player forms open and save (F-03, `us1-*`); a match with overtimes and their removal, with the call-up and the grid reachable (F-A2, `us3-planning`); the banners and legend on a phone in portrait and a tablet in landscape (F-A4, `us2-match-and-call-up`, `us4-warnings`); and the time field of the match form (F-02, `us2-match-and-call-up`: on iOS the flow only asserts «12:00» after «Añadir hora»).

**What this does NOT cover:**

- **F-02 on iOS:** the flows never pick a time on a daylight-saving day, and the iOS time wheels are not visible to Maestro (decision of 2026-11-20), so the change of the inline time picker is only shown not to break the form. The 29 March scenario was checked on the Android emulator only.
- The iPad in portrait, an iPhone in landscape, a real iPhone or iPad, the 100 ms repaint measurement of T060 (by hand on the 5th-generation iPad), and Android on a tablet emulator for `us4-warnings`.
- **Disk:** to fit the free space, the iOS build cache of the project (`DerivedData`, 4.4 GB, regenerable) was deleted after the build, and the app was kept in a copy to install it on the iPad.

**Tasks:** T060 stays unticked: its flow still has to pass on an Android tablet and the 100 ms measurement is still to be done by hand.

## Security review at the D2 close (T061) (2026-11-21)

Scope: the whole D2 delivery as it stands on `origin/main` (`b8a57c5`, clean tree, branch `docs/t061-d2-close`), against the audit of 2026-11-13 ("Security · D2 close") and the later ones (T087 and T088, Expo SDK 58 patches, osv-scanner exceptions). Role: `.agents/roles/security.md`; checklist: `docs/security.md`, "Audit of each change". The four areas asked by T061 are: the D2 dependencies, the backup plugin and configuration, the data layer and the navigation. Constitution principles 3 (offline, nothing leaves the device) and 5 (children's data, no logs, no Android backup) are checked in each. Nothing in the code was changed, no dependency was installed, and `scripts/verify.sh`, Stryker and the Jest suite were not run (a full Stryker run was using the CPU).

### What was run

| Check                                                                                                                                                                 | Result                                                                                                                                                                            |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm audit --omit=dev --json` piped to `node scripts/check-npm-audit.mjs` (as `verify.sh` does)                                                                       | "no unapproved high or critical advisories", exit 0. Counts: production tree 20 moderate, 0 high, 0 critical; full tree 36 moderate, 0 high, 0 critical                           |
| `osv-scanner scan source --lockfile=package-lock.json`                                                                                                                | "No issues found"; 9 vulnerabilities filtered by the 7 `osv-scanner.toml` entries, each with reason, approval and an expiry of 2027-02-08 or 2027-02-10; no unused-ignore warning |
| `gitleaks git --redact --no-banner`                                                                                                                                   | 220 commits scanned, no leaks                                                                                                                                                     |
| `semgrep scan --config p/typescript --config p/react --config p/secrets --error` over `src scripts plugins app.config.js`                                             | exit 0, no findings (`verify.sh` scans `src scripts`; `plugins` and `app.config.js` added here)                                                                                   |
| `npx expo prebuild --no-install --clean` in two temporary copies outside the repository (scratchpad), one without `APP_VARIANT` and one with `APP_VARIANT=production` | Both finished; no `ios/` or `android/` was created in the repository (`git status` clean)                                                                                         |
| `xattr -l` on `Documents/SQLite` of the app containers left by the Maestro runs on the iOS simulators                                                                 | iPhone 17 and iPad Pro 11-inch (M5): `com.apple.metadata:com_apple_backup_excludeItem: com.apple.MobileBackup` on the folder that holds `planificador.db`, `-wal` and `-shm`      |

### 1. D2 dependencies

Compared `package.json` and `package-lock.json` with `plan.md`, "New dependencies".

| Package                                 | Plan                  | Installed (lock) | Licence    | Install script | Native code and network use                                                                                                |
| --------------------------------------- | --------------------- | ---------------- | ---------- | -------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `expo-sqlite`                           | `~58.0.17` at T024    | 58.0.18          | MIT        | none           | Native SQLite module; no permission in its Android manifest; no `fetch` or socket in its JS build; plugin has no options   |
| `drizzle-orm`                           | `^0.45.4`             | 0.45.4           | Apache-2.0 | none           | Pure JS; no dependencies; only its `expo-sqlite` entry points are imported from `src/`                                     |
| `drizzle-kit` (dev)                     | `^0.31.11`            | 0.31.11          | MIT        | none           | Build tool; its `esbuild` copies have install scripts (see below); never in the app (`npm ls --omit=dev` has no `esbuild`) |
| `zustand`                               | `^5.1.0`              | 5.1.0            | MIT        | none           | Pure JS, no dependencies, `scripts: {}`                                                                                    |
| `better-sqlite3` (dev) and its `@types` | `^13.1.1`, `^9.6.0`   | 13.1.1, 9.6.0    | MIT        | none           | `devOptional`; imported only from `tests/` (grep: four files, all under `tests/`)                                          |
| `@expo/ui`                              | `~58.0.28` (template) | 58.0.29          | MIT        | none           | Used only for `DateTimePicker` (two files in `src/ui/`). Its Android image loader uses OkHttp, but no image view is used   |
| `expo-splash-screen`                    | template              | 58.0.14          | MIT        | none           | Used in `src/app/_layout.tsx` only (`preventAutoHideAsync`, `hideAsync`)                                                   |
| `react-native-gesture-handler`          | `~3.3.0`, D3 (RF-052) | 3.3.0            | MIT        | none           | Not imported in `src/`; it is a peer of `expo-router`, so it stays. No permission                                          |

- **No package outside the plan was added after D2 started.** The 2026-11-17 patch bumps (`expo`, `expo-router`, `expo-sqlite`, `@expo/ui`, `expo-dev-client`, `expo-web-browser`, `jest-expo`) are recorded in `plan.md` and were audited on 2026-11-17; the lock still has only `https://registry.npmjs.org/` URLs, an integrity hash on every entry, and no new install script.
- **Install scripts in the lock (5, all development or optional):** three `esbuild` copies (`0.18.20` under `@esbuild-kit/core-utils`, `0.25.12`, and `0.28.2` under `tsx`), `fsevents` and `@parcel/watcher`. None is in the app. The `esbuild` 0.18.20 advisory is the approved exception of 2026-11-13.
- **`better-sqlite3` 13.1.1** has no install script and no `node-gyp` step in the lock: its tarball ships prebuilt `.node` binaries (`prebuilds/darwin-arm64.node`, `linux-x64.node`, and others). The plan said "built or downloaded at install". This changes nothing for the app (it is `devOptional`, nothing in `src/` imports it, and it has no `expo-module.config.json` for autolinking), but the binaries are trusted through the lock's integrity hash and not built from source (SEC-T061-6).
- **Licences of the non-development tree:** MIT for the app packages. The few non-permissive ones are build tools and never in the app bundle: `lightningcss` and its platform packages (MPL-2.0, Expo/Metro CSS), `node-forge` (`BSD-3-Clause OR GPL-2.0`, dual-licensed, Expo CLI), `caniuse-lite` (CC-BY-4.0, data), `argparse` (Python-2.0). No GPL-only or AGPL entry. I did not inspect the bundle to prove the tools are absent from it.
- **Maintenance:** every D2 package is current (patch versions of SDK 58 or the latest minor of its line); `drizzle-orm` stays on 0.45, as the plan decided (1.0 is a release candidate). `@types/better-sqlite3` 9.6.0 is older than `better-sqlite3` 13 (known, in the plan).
- **Unused packages:** `expo-web-browser`, `expo-image`, `expo-glass-effect` and `expo-device` are in `package.json` (phase 0 template) and imported by no file in `src/`, `tests/`, `plugins/` or `scripts/`; they are autolinked native modules and are not in the `plan.md` table (SEC-T061-3).

### 2. Backup plugin and configuration

Prebuild output read in both temporary copies (`APP_VARIANT` unset and `production`).

- **`app.json`:** `android.allowBackup: false`; `./plugins/with-backup-exclusion.js` listed once; `android.blockedPermissions` has the four permissions of the checklist; scheme `planificadorperiodos`; no `permissions` list, no `extra`, no `updates` section, no keys; `experiments.typedRoutes: true`. `app.config.js` is 25 lines: it reads only `process.env.APP_VARIANT`, does no network, file or `eval` work, and adds `INTERNET` to the blocked list only when the value is exactly `"production"`.
- **Android manifest, both variants:** `<application>` has `android:allowBackup="false"`, `android:dataExtractionRules="@xml/data_extraction_rules"` and `android:fullBackupContent="@xml/full_backup_content"`, once each. `data_extraction_rules.xml` has 18 `domain=` entries (nine in `<cloud-backup>`, nine in `<device-transfer>`); `full_backup_content.xml` has 9.
- **Android permissions:** without `APP_VARIANT`: `INTERNET` present (needed by Metro in development); `READ_EXTERNAL_STORAGE`, `SYSTEM_ALERT_WINDOW`, `VIBRATE` and `WRITE_EXTERNAL_STORAGE` carry `tools:node="remove"`. With `APP_VARIANT=production`: the same four plus `INTERNET` carry `tools:node="remove"`. The debug overlay manifest (`android/app/src/debug/AndroidManifest.xml`) adds `SYSTEM_ALERT_WINDOW`, which only exists in the debug variant. T088 holds; SEC-D2-1 is closed for the permissions in the code.
- **iOS `AppDelegate.swift`:** the tagged block `with-backup-exclusion-ios` appears once, inside `application(_:didFinishLaunchingWithOptions:)` and before `let delegate = ReactNativeDelegate()`. It builds `.documentDirectory` + `"SQLite"`, creates it if missing, sets `isExcludedFromBackup`, deletes nothing, and its `catch` logs one fixed line with no path and no error (SEC-T026-1 stays fixed).
- **The attribute is really set on the simulators.** This closes the iOS half of SEC-D2-5 / SEC-T026-2: on the iPhone 17 and the iPad Pro 11-inch simulators, `Documents/SQLite` has `com.apple.metadata:com_apple_backup_excludeItem`. A real iPhone or iPad is still on the release list.
- **Same folder as the database:** `src/data/database.ts` calls `openDatabaseSync(DATABASE_NAME, { useNewConnection: true })` with no `directory`, so the file, the WAL and the shared-memory files are in the excluded folder, and the dev inspector never registers the connection. `git grep` finds no `AsyncStorage`, `SecureStore`, `expo-file-system`, `localStorage` or `MMKV` in `src/`: nothing else is stored on the device.
- **iOS `Info.plist` (dev-client prebuild):** `NSAllowsArbitraryLoads` is `false`; `NSAllowsLocalNetworking`, `NSBonjourServices` (`_expo._tcp`) and `NSLocalNetworkUsageDescription` come from `expo-dev-client`; the URL schemes are `planificadorperiodos`, `com.fernando.planificadorperiodos` and `exp+planificador-periodos`. `ITSAppUsesNonExemptEncryption` is not set. No `eas.json` exists. These are the release items of SEC-D2-1 and SEC-D2-2 (SEC-T061-2, SEC-T061-5).
- **Workflow:** `.github/workflows/verify.yml` has `permissions: contents: read`, actions pinned to commit SHAs, and gitleaks and osv-scanner downloaded with SHA-256 checks. Unchanged since the last audit.

### 3. Data layer (`src/data/`)

- **SQL injection: none possible.** Every query is a Drizzle builder with bound values (`select`, `insert`, `update`, `delete`, `eq`, `and`, `inArray`, `onConflictDoUpdate`). The only `sql` templates are `${matches.overtimeCount} + 1` (a column reference, no input) and the static `CHECK` constraints in `schema.ts`. The only raw statements are the two fixed `PRAGMA` strings in `database.ts`. No SQL is built by concatenation or interpolation in `src/`.
- **Names stay on the device and out of logs.** No `console`, `NSLog` or log call in `src/` (grep; `eslint.config.js` has `no-console: error` and forbids `fetch`, `XMLHttpRequest`, `WebSocket` and `EventSource`, also through `globalThis`, `window`, `self` and `global`). The only native log is the plugin's fixed line. Errors are dropped on purpose: `database.ts` rethrows, `use-database-start.ts` discards the reason, and the `catch` blocks of the state layer (all without a binding) turn failures into `saveFailed`, `unchanged` or `notFound`. The two `throw new Error` messages in `grid-repository.ts` hold only numeric ids and never reach the screen. No network, `Linking`, `WebBrowser`, share, clipboard or analytics call in `src/`.
- **Migrations:** one migration (`0000_*.sql`: `CREATE TABLE` and `CREATE INDEX` only, no `DROP`, `DELETE` or `ALTER`); `migrations/bundle.ts` is generated by `scripts/bundle-migrations.mjs`, which uses Node built-ins and writes through a temporary file. `PRAGMA foreign_keys = ON` and `journal_mode = WAL` run before `migrate`.
- **Error paths (T087):** `openAppDatabase` closes its own client and rethrows when a pragma or the migration fails, and `opened` stays unset; `initializeDatabase` clears its shared promise on failure so the next press of «Reintentar» tries again; the root layout shows only the fixed texts `db.openFailed` and `db.retry`; nothing is deleted or reset. Multi-row writes run in `db.transaction` (`createMatch`, `createPlayerInMatch`, `saveCellChanges`, `removeLastOvertime`), and `saveCellChanges` rejects entries of another match before its first write.
- **Layers:** `expo-sqlite` is imported only by `src/data/database.ts`; `better-sqlite3` and `drizzle-orm/better-sqlite3` only by four files under `tests/`; `src/state/` uses `zustand/vanilla` and `useStore`, with no `devtools`, `persist` or `zustand/middleware`.
- **At rest:** the database is a plain SQLite file in the app sandbox, protected by the operating system (iOS file protection, Android per-app storage and device encryption) and not encrypted by the app. Principle 5 does not ask for more; recorded so nobody assumes otherwise.

### 4. Navigation (`src/app/`)

- **Route parameters:** the seven dynamic routes read `teamId` or `matchId` with `useLocalSearchParams` and parse it with `parseTeamId` or `parseMatchId` (`src/state/route-params.ts`): only the canonical text of a positive safe integer passes; arrays, `01`, `1.0`, `+1`, ` 1`, `1e3` and unsafe numbers give `null`, and the screen shows `NotFound`. No route reads any other parameter and no route reads a query string.
- **Routes carry only numeric ids.** Every `router.push` and `router.replace` builds `/teams/${id}`, `/matches/${id}/...` or the typed `/matches/[matchId]` object from a parsed or database id. Names, categories and notes are in no path. The team name appears only as the native header title.
- **Deep links (`planificadorperiodos://`) trigger nothing destructive.** No route writes on open. The effects in the app are: `loadTeams` (list, `select` only), `useOpenRouteTeam` (F-03: `openTeam`, `select` only), `useOwnSession` (`openMatch`, `select` only) and the new-match draft `reset` (reads the team's players into memory). Every write (`createTeam`, `updateTeam`, `addPlayer`, `createMatch`, `addToCallUp`, `removeFromCallUp`, `createPlayerInMatch`, `saveCellChanges`, `addOvertime`, `removeLastOvertime`, `undo`) is called from a button, a form submit or a cell tap. The F-03 change (opening from a focus effect) did not add a write. The call-up and new-player routes still show `NotFound` unless the open session belongs to the id in the link (`view.matchId !== id`), so a crafted link cannot act on another match. While the database is opening the layout renders `null`, and while it failed it renders only the message, so no route code runs.
- **Typed routes:** `experiments.typedRoutes: true`; the one object-form navigation uses the typed pathname. `tsc` was not run here.
- **No catch-all and no `+not-found`:** a link to a path that matches no route (for example `planificadorperiodos://foo`) falls to Expo Router's default unmatched screen. It performs no action, but its text is not from `es.json` and it was not seen on a device (SEC-T061-4). Update 2026-11-28: the Spanish `+not-found` screen now exists (PR 29, SMALL-2) and is covered by Jest; the check on a device or simulator is still not done.
- **Android and iOS entry points:** one exported activity with one `VIEW` intent filter for the app scheme (and the dev-client one); the `https` `<data>` entry at the top of the manifest is Expo's `<queries>` block, not an intent filter.

### Findings

| ID         | Severity                               | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Action                                                                                                                                                                                                                                                                                              |
| ---------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SEC-T061-1 | Important, before the release (not D2) | The `INTERNET` block is still opt-in (SEC-D2-7): the generated manifest drops it only with `APP_VARIANT=production` (checked in the prebuild above), there is no `eas.json`, and a build made without the variable keeps `INTERNET` with no error (principle 3). No release can be built by mistake today.                                                                                                                                                                                                                                                                                                                                                         | Unchanged from SEC-D2-7: create `eas.json` with `build.production.env.APP_VARIANT = "production"`, build with it, run `aapt dump permissions` on the APK or AAB and require that `INTERNET` is absent, and check the app works offline. Already in `docs/security.md`, "Before each release".       |
| SEC-T061-2 | Important, before the release (not D2) | Dev-client residue is still in the prebuild of the production variant: the Android intent filter has the scheme `exp+planificador-periodos`, and the iOS `Info.plist` has the local-network keys (`NSLocalNetworkUsageDescription`, `NSBonjourServices`, `NSAllowsLocalNetworking`) and the same scheme. Whether the Release binary drops them was not checked here (no Gradle or Xcode build).                                                                                                                                                                                                                                                                    | Remaining part of SEC-D2-1, already in "Before each release": review the merged release manifest and the `Info.plist` of the Release build and MobSF on the APK and IPA; if the keys remain, decide with Fernando how to remove them (a config plugin or excluding `expo-dev-client` from release). |
| SEC-T061-3 | Minor                                  | Four template packages are in `package.json`, imported by no file of the repository and not listed in `plan.md` (they predate it, phase 0): `expo-web-browser`, `expo-image`, `expo-glass-effect`, `expo-device`. They are MIT, have no install script and add no permission, but they are autolinked native code, and `expo-image` (like the image loader of `@expo/ui`) can load images from URLs. With `INTERNET` blocked in production they are inert; they still are surface and "nothing just in case" (principle 6). `expo-web-browser` was already noted on 2026-11-17.                                                                                    | Fernando decides: remove the four in a small change (`npm uninstall`, and `expo-web-browser` also from `app.json` `plugins`), or keep them and record the reason in `plan.md`. Not blocking.                                                                                                        |
| SEC-T061-4 | Minor, not security                    | There is no `src/app/+not-found.tsx`: a deep link to a path that matches no route shows Expo Router's default unmatched screen, probably in English and with the path. It does no action and exposes only what the link already says. Not seen on a device.                                                                                                                                                                                                                                                                                                                                                                                                        | For the Reviewer and the device test: open `planificadorperiodos://foo` once; if the text is English, a small change adds a Spanish `+not-found` route (principle 7).                                                                                                                               |
| SEC-T061-5 | Minor, carried over                    | Still open from earlier audits, none caused by D2 code: SEC-D2-2 (`ITSAppUsesNonExemptEncryption` not set: set `ios.config.usesNonExemptEncryption: false` before the first iOS upload); SEC-D2-4 (the 7 `osv-scanner.toml` entries expire on 2027-02-08 and 2027-02-10, and `ignoreUntil` is deprecated in favour of `effectiveUntil`, which `scripts/check-npm-audit.mjs` line 20 also reads); SEC-D2-5, Android half (E-028: a new phone must receive no data; `bmgr` or a device transfer, manual); SEC-D2-9 (dark-mode legibility of the start-up failure message, device only). The iOS half of SEC-D2-5 is closed by this audit (simulator `xattr`, above). | Renew or drop the osv exceptions together before 2027-02-08. The rest are on the release and device lists.                                                                                                                                                                                          |
| SEC-T061-6 | Informational                          | `better-sqlite3` 13.1.1 ships prebuilt native binaries in its npm tarball and has no install script (the plan expected a build or download at install). Development only; not autolinked; pinned by the lock's integrity hash.                                                                                                                                                                                                                                                                                                                                                                                                                                     | None. If a Dependabot-style update of the lock ever changes its integrity or adds an install script, look at it again.                                                                                                                                                                              |

Closed or confirmed by this audit: SEC-D2-1 (permissions, in the code), SEC-D2-3 (T087), SEC-D2-8, SEC-T026-1, SEC-T026-2 (iOS simulator), SEC-T026-3, SEC-T024-2 and SEC-T024-3 (still hold). The osv-scanner exceptions no longer include the two withdrawn advisories (SEC-SDK58-2 is moot).

### What I could NOT verify

- **No device and no Android emulator.** Not run: the app on screen, a deep link on a device, a real backup or device transfer on Android (E-028), `xattr` on a physical iPhone or iPad, the `NSLog` line when the attribute write fails.
- **No release build.** I read `prebuild` output only (no Gradle or Xcode build, no merged release manifest, no `Info.plist` of a Release build, no APK, AAB or IPA, no MobSF). SEC-T061-1 and SEC-T061-2 stay on the release list for that reason.
- **Package contents.** I read the `package.json`, manifests and sources of the packages in the table in `node_modules`, not every published tarball, and I did not check the app bundle for build-time tools.
- **Tests and tooling:** `tsc`, ESLint, Jest, Stryker and `scripts/verify.sh` were not run, on instruction. The scanners above are the ones `verify.sh` runs, run by hand.
- **GDPR and store declarations** (collects no data, privacy manifest of the iOS build) are release tasks.

### Verdict (Security at the D2 close, T061)

- **Blocking:** none.
- **Important:** two, both for the release and not for D2 (SEC-T061-1, SEC-T061-2), already on the "Before each release" list of `docs/security.md`.
- **Minor:** three (SEC-T061-3, SEC-T061-4, SEC-T061-5). **Informational:** one (SEC-T061-6).
- From a security standpoint T061's condition is met: D2 can close. Principles 3 and 5 hold in the code: no network call, no analytics or third-party SDK, no `console` or log with player data, parameterised queries only, backups excluded on Android (generated manifest and XML) and on iOS (generated code and `xattr` on two simulators), no route writes on open. Files changed by this audit: this section only.

## Mutation testing at the D2 close (T061) (2026-11-21)

Branch `docs/t061-d2-close`, from `main` at `b8a57c5`. No code changed. This section closes finding I2 of the D2 verification (the 19 survivors outside `undo.ts` were not listed one by one) and records the mutation times T061 asks for.

### Local runs (10-core Mac, 4 test runners and 5 checkers)

| Run                                                      | Command                                                                                    | Time                   | Result                                                                              |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ---------------------- | ----------------------------------------------------------------------------------- |
| Full (every mutant, no incremental file, fresh checkout) | `npx stryker run --incremental --incrementalFile reports/stryker-incremental.json --force` | **353 s (5 min 53 s)** | 804 mutants: 470 killed, 20 timed out, 27 survived, 0 without coverage; **94.78 %** |
| Incremental, right after the full run                    | the same command without `--force`                                                         | **28 s**               | Same result; 789 of the 804 results came from the file and 15 were run again        |

`ios/` and `android/` did not exist in this worktree (fresh checkout), so Stryker did not fail copying `ios/Pods`. The score (94.78 %, threshold 80 %) and the survivor count (27) are the same as in the verification of 2026-11-13; the D1 run recorded 93.89 % with the same 27 survivors.

### CI runs (GitHub Actions, workflow `verify`, from `gh run list`)

- **Runs on a pull request:** 3 to 5 minutes. They print "Mutation testing (skipped: no domain changes)", because none of the PRs of 2026-11-20 and 2026-11-21 touches `src/domain/`.
- **Runs on `main` after each merge** (`STRYKER_INCREMENTAL=1` and `STRYKER_FORCE=1` in the workflow): 18 to 30 minutes in total. In run 44943343890 (`main` at `b8a57c5`) the mutation step went from 19:56:52 to 20:12:17, about **15 min 25 s**, 804 mutants, **94.78 %**, with the cache restored ("Cache restored successfully", 183 KB) and then rebuilt by `--force`. So on `main` the cache is restored but never used to skip mutants; on a PR that changes the domain it would be used.
- The CI runs right after T024, T080, T028 and T029 on the D2 branch are not in this list (only the latest 25 runs were read); the numbers above are the ones measured on 2026-11-21.

### The 19 survivors outside `undo.ts` (27 in total, the 8 of `undo.ts` are classified above)

The Stryker clear-text output lists them; every one was read against the code. None is a real gap of a D2 behaviour.

**`bounded-flow.ts` (9), all equivalent.** The flow network of "rule impossible" (RF-067) only reads cells that were written first.

| Line         | Mutation                                                  | Class      | Why                                                                                                                                                                                              |
| ------------ | --------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 62:27, 62:72 | `via` is `new Array()` / filled with `+1` instead of `-1` | Equivalent | `via` is read only for nodes the search reached, and those were written first (`via[arc.to] = index`). The initial value is never read.                                                          |
| 63:18        | `seen` is `new Array()`                                   | Equivalent | An unset `seen[x]` is `undefined`, which is falsy like `false`.                                                                                                                                  |
| 64:20        | `seen[source] = false`                                    | Equivalent | The source can only be reached again through an arc that comes back to it; its arcs were all explored at the first step and capacities do not change during one search, so nothing new is found. |
| 66:24        | `head <= queue.length`                                    | Equivalent | The extra step reads `queue[length]` = `undefined`; `outgoing[undefined] ?? []` is empty.                                                                                                        |
| 91:18        | `excess` is `new Array()`                                 | Equivalent | `excess[x] ?? 0` already covers the unset nodes, and a node with excess 0 adds no arc.                                                                                                           |
| 105:9        | `value >= 0`                                              | Equivalent | An arc of capacity 0 from the super-source is never used (`capacity <= 0` is skipped) and adds 0 to `required`.                                                                                  |
| 108:16 (two) | `else if (true)` / `value <= 0`                           | Equivalent | Here `value` is already `<= 0`; for `0` the arc to the super-sink has capacity 0, never used.                                                                                                    |

**`marking.ts` (5), all defence only.** They are the second guards of functions whose caller already refuses a cell or column outside the grid (`canOpenCellMenu` in `cell-menu.ts:36`, `cellExists` in `tapCell`). They fire only with a cell or a column that is not in the grid, which no real action builds (RF-086, property test "no marks outside the grid").

| Line        | Mutation                                                       | Class                                                                                                        |
| ----------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| 68:7        | `markSub`: `if (!cellExists(...)) return grid` → `if (false)`  | Defence only (the only caller, `chooseCellMenuOption`, has returned `unchanged` for a cell outside the grid) |
| 103:7       | `removeMark`: same guard                                       | Defence only (same caller; and removing an absent mark returns an equal grid)                                |
| 79:21 (two) | `replaceableStarters`: `columnKey(c) === key` → `true` / `!==` | Defence only (only matters for a column not in the grid, which has no marks, so the list is `[]` anyway)     |
| 81:7        | `if (!inGrid) return []` → `if (false)`                        | Defence only (same reason)                                                                                   |

**`rule-feasibility.ts` (2), equivalent.** Line 12:7, `players < MAX_STARTERS_PER_PERIOD` → `false` or `players <= ...`: the early `true` is a shortcut. With fewer than 5 players the flow cannot give 5 X to a window period, and with exactly 5 players every one would have to play every window period, which breaks the minimum of rests (`minRested` is 1 or 2). So the answer is `true` either way.

**`column.ts` (1), defence only.** Line 48:5, `column.number >= 1` → `true` in `isRuleWindowColumn`: a period with number 0 or less is never built (`periods()` starts at 1). A one-line test with `{ kind: "period", number: 0 }` would kill it; it was not added because it would change `src/domain/` tests in a docs-only close (see "Open decision" below).

**`overtime.ts` (1), equivalent.** Line 11:7, `if (grid.overtimeCount === 0) return []` → `if (false)`: the keys of an overtime number 0 (`OT0`) never hold a mark, so `lastOvertimeHasMarks` is `false` either way, and `lastOvertimeKeys` has no other caller.

**`player-order.ts` (1), equivalent.** Line 21:12, `valueA < valueB` → `<=`: that line only runs when `valueA !== valueB`, so `<=` and `<` are the same.

**Total:** 19 survivors, 13 equivalent (`bounded-flow.ts` 9, `rule-feasibility.ts` 2, `overtime.ts` 1, `player-order.ts` 1) and 6 defence only (`marking.ts` 5, `column.ts` 1). No D2 domain file has a survivor (`squad-validation.ts`, `match-input.ts`, `match-date.ts`: 0). I2 is closed.

### Open decision

- Add the one-line test for `column.ts:48` (and tests passing a cell outside the grid to `markSub` and `removeMark`) to reach 100 % on these files? It would raise the score by about 0.4 points and change nothing in the app. Recommended: no; the survivors are documented and the threshold is met with margin.

## Codex review · docs/t061-d2-close (2026-11-21)

Run: `scripts/review.sh specs/001-planificador-v1 origin/main` at commit `447a8a6`. **All three minor findings were fixed in the next commit** (reuse count 789 and 15, the two scores told apart, the merged PR recorded as merged). Full output: [codex-review.md](codex-review.md), which replaces the previous one.

**Verdict as stated by Codex:** 0 BLOCKING, 0 IMPORTANT, 3 MINOR. No blocking finding, so the phase 8 gate is met.

| #   | Finding                                                                                                                                                                                                                                                       | Decision                                                          |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 1   | **MINOR. Incorrect cache reuse count:** the incremental log reports 789 of 804 results reused, which contradicts "804 … none run again" in the Mutation testing section (review.md:1405). Fix: record 789 reused and 15 not reused.                           | Pending: not fixed in this review. Recorded for the orchestrator. |
| 2   | **MINOR. Incorrect D1 score comparison:** D1 recorded 93.89 %, whereas this run reached 94.78 % (review.md:1407). Only the survivor count, 27, matches. Fix: distinguish the two scores and keep the matching comparison with the 2026-11-13 D2 verification. | Pending: not fixed in this review. Recorded for the orchestrator. |
| 3   | **MINOR. Already merged PR listed as pending:** D2 PR #5 was merged on 2026-11-17 as `3e64306`, but summary.md (line 753) and tasks.md (line 1019) list it as pending. Fix: record the merge as completed and keep the outstanding device checks pending.     | Pending: not fixed in this review. Recorded for the orchestrator. |

Codex's category results: 1. requirements, examples and scope: no new findings; 11 RFs assigned to the pending D3 still lack test names. 2. Constitution, layers, conventions and glossary: none introduced. 3. Test integrity: none introduced, no tests changed. 4. Security: none introduced; documented release checks remain pending. 5. Explanations and reports: the three MINOR findings above. 6. Simplicity, clarity and efficiency: no findings.

Codex ran type checking, lint, formatting, focused and skipped test detection, traceability and `git diff --check`, all passing. It inspected the existing verification and Stryker logs but did not rerun full verification or device tests. It could not check the PR or CI status because GitHub was unreachable, so the CI figures were not independently confirmed by Codex.

## Codex review · fix/osv-effective-until (2026-11-21)

Both minor findings were fixed in the next commit (the form says «the next verification run»; the completion report is in `summary.md` and the Security and verification record is in the section below).

Run: `scripts/review.sh specs/001-planificador-v1 origin/main` at commit `e852353`, reviewing `git diff origin/main...HEAD`. Full output: [codex-review.md](codex-review.md), which replaces the previous one.

**Verdict as stated by Codex:** 0 BLOCKING, 0 IMPORTANT, 2 MINOR. No blocking finding, so the phase 8 gate is met.

| #   | Severity | Finding                                                                                                                                                                                                                                                                                                                                                                | Decision                                                          |
| --- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 1   | MINOR    | **The report promises a weekly scan that is not configured.** `small-change-form-osv-effective-until.md:45` says a "weekly scan" would detect future changes. The only verification workflow runs on pull requests and pushes to `main`; the weekly Dependabot checks cover GitHub Actions updates. Fix: replace "the weekly scan" with "the next verification run."   | Pending: not fixed in this review. Recorded for the orchestrator. |
| 2   | MINOR    | **The completion report is missing.** `summary.md:706` still lists this migration as pending, and neither `summary.md` nor `review.md` records this branch's implementation and verification outcome. Fix: append the migration summary and the actual verification results, mark the migration part of the pending item resolved, and keep exception renewal pending. | Pending: not fixed in this review. Recorded for the orchestrator. |

Codex's category results: requirements and scope: the migration matches the approved small-change form, with no application behaviour added. Constitution, layers, conventions and glossary: no findings. Test preservation: no assertions removed or weakened; reverting the key breaks the relevant scenarios. Security: no findings; all seven IDs, reasons, approvals and expiry timestamps are preserved. Explanations and reports: the two MINOR findings above. Simplicity and efficiency: no findings.

Codex ran TypeScript, ESLint, formatting of the changed supported files, focused and skipped-test checks, traceability, `git diff --check` and 12 in-memory scenarios using the actual script source. It did not run full Jest, `verify.sh`, fresh vulnerability scans or PR status, because of filesystem and network restrictions. This review does not certify whole-spec completion: the specification remains in progress, with D3 tasks pending.

## Security and verification · fix/osv-effective-until, SEC-D2-4 (2026-11-21)

**Verification (`npm run verify`, after the commit `e852353`):** green. Types, lint, format, no focused or skipped tests, 3,212 Jest tests passed (one new: an exception with the old `ignoreUntil` key does not approve), traceability OK, Expo Doctor 20/20, mutation testing skipped (no domain changes), osv-scanner «No issues found» **without the deprecation warning**, gitleaks no leaks, Semgrep clean. Before the change, the three tests that depend on an approved exception failed against the old script, for the right reason.

**Security (role `security`):** no blocking or important finding. A diff against `origin/main`, ignoring the key name, shows the seven IDs, the dates (2027-02-08 and 2027-02-10) and the reasons are identical, and the 90-day maximum of `docs/security.md` still holds. `scripts/check-npm-audit.mjs` reads only the new key, so an entry with the old key does not count as approved and `npm audit` fails on it (osv-scanner still honours the old key for now: the stricter tool wins). The regex was probed with crafted files and is not fooled by the key inside a reason string, a commented key, a trailing comment, a malformed month or a quoted date.

- **SEC-OSV-EU-1 (minor, latent):** `effectiveUntil` is also a key of osv-scanner's `[[PackageOverrides]]`, and the script only splits on `[[IgnoredVulns]]`: such a table placed after the last exception could lend it a date. The file has none today. If one is ever added, cut each block at the next `[[` line.
- **SEC-OSV-EU-2 (minor, before this change):** the script does not validate the full date format (a bare year or a date without time is accepted) and does not enforce the 90 days. Optional hardening, as a separate change.
- **SEC-OSV-EU-3 (informational):** the tests cover past date, missing date and old key; not covered: `[[PackageOverrides]]`, a malformed date, a key in a reason string.

## D3 plan review (phase 4) · 2026-11-21

Reviewer subagent, clean context. Scope: the D3 part of `specs/001-planificador-v1/plan.md` and `tasks.md` as changed by the Planner on branch `docs/d3-planner-review` (T062–T079 and the new T093–T097, the 11 D3 rules, "Explanation before running · D3 (2026-11-21)", "D3 design after the review of 2026-11-21", the new "Deviations" row), read against `spec.md`, the constitution, `docs/architecture.md`, the D2 lessons and `src/` as it is on the branch. No shell was available to me: I could not run `git diff`, `tsc`, the traceability script or `npx prettier --write` (see "Not verified"). Everything below was checked by reading files.

### Verdict

**No blocking finding.** There are 5 important findings (I-1 to I-5) and 8 minor ones (M-1 to M-8). The plan can go to Fernando once the Planner has fixed the important ones, which are all corrections to `plan.md` and `tasks.md` and need no change of scope; the six questions D3-1 to D3-6 still need his answers. Level: Large (spec 001), correctly classified; D3 touches `src/domain/` only in T067.

### Important

- **I-1 · Two tasks use something a later task builds (check 2).** The order of work is T069, T095, T070. (a) T069, "Boundaries", says E-032 list half: "after its time is cleared and saved (T095) the next load shows no time". T095 does not exist yet when T069 runs. (b) T095, "Sequences", says "change the format through the session (T070), then `save()`". T070 does not exist yet when T095 runs. Fix: in T069 write the cleared time with `updateMatchDetails` from T068; in T095 change the format with `changeMatchFormat` from T068 (the draft never writes the format, which is what the scenario proves), and keep the session-level proof in T070 and T096. All other dependencies hold: T097 before T064, T093 before T064 and T065, T063 before T065, T070 before T072 and T096, T095 before T072, T071 before T077's "list of every match no longer shows its matches", T089–T091 already in `src/ui/` (`date-time-field*.tsx`, `no-time.tsx`; `es.json` has `match.noTime` and `match.addTime`).
- **I-2 · D2 tests that D3 changes or weakens are not all named (checks 5 and 8, D3 rule 10).** The two D2 titles that T062 and T064 say they rewrite exist exactly as quoted: `src/state/match-session-store.tap.test.ts:134` "RF-049: tapping an X in a period that has a sub is unchanged in D2: the confirmation arrives in D3", and `tests/app/match-screen.marks.test.tsx:110` and `:149` ("RF-055 RF-044: a sixth tap in a full P1 changes nothing, shows nothing and leaves nothing to undo (D2 limit)", "RF-049 RF-055: an X in a period with a sub does nothing yet (D2 limit), and the circled X still empties"). But two more tests depend on the D2 behaviour and are not named: `src/state/match-session-store.tap.properties.test.ts` and `src/state/match-session-store.undo.properties.test.ts` (random taps, with the comment "the questions arrive in D3" at line 54 of the second). With D3, the first tap that reaches a full rule-window period sets `pending`, and every later tap in the sequence returns `unchanged` until an overtime action or an undo publishes. Both properties still pass (they accept `unchanged`), so they go weaker without failing: the sequences stop exercising marks after the first question. Also, RF-055's criterion says "no sequence of taps, long presses, format changes or undos leaves any period with 6 X", and no D3 task adds a property test over sequences that include the answers, the menu choices and `changeFormat`; T062 and T097 only state it as an example. Fix: name the two property files in T062's "Existing tests updated here" (a question step is answered or cancelled in the sequence so the sequence keeps its power), and add to T097 or T070 one fast-check property over taps, answers, `chooseReplaced`, menu choices, `cancelQuestion`, undo and `changeFormat` that checks "no column above 5 X" and "the database holds the published grid", with a literal title carrying RF-055 and RF-057.
- **I-3 · T071 is probably over three hours (check 3).** It creates two routes' worth of work in one commit: `src/app/matches/index.tsx`, the team screen turned into one `SectionList`, `team-sections.tsx`, `match-list-item.tsx`, the «Todos los partidos» button, the rewrite of `screenOptionsFor` into a table, new `es.json` keys, two test files with ten scenarios, E-019 through the interface and several `renderRouter` sequences. Suggested split: (a) the table for `screenOptionsFor` and the list of every match with its item and button; (b) the team screen sections, E-019 and the ownership regression. T062, T064 and T072 are also long; they are plausible within three hours only if the Test designer keeps the scenario tables as `it.each`. Add a line in the D3 rules: a task that overruns is split with a new ID, as in D2.
- **I-4 · New names are not in the glossary (constitution 17, `docs/architecture.md` "A new concept is added here before it is used").** `PendingQuestion` (and the term "question" for a pending dialog), `MatchFieldsState`, the details draft, `compareMatches` and `ReplaceableStarters` as a view field are used in code by D3 but are not in the architecture glossary (only `MatchView`, `RowView`, `ColumnView`, `CellView` and `MatchListItem` are). The plan's "Glossary additions (T003)" does not list them. Changing `docs/architecture.md` needs an approved ADR (rule 11): do as ADR-005 and ADR-004 did, with a consequence line in a short ADR, and add the rows before T062.
- **I-5 · Texts: the spec table must be updated before the tasks that need it, and the plan changes an approved text.** `confirm.deleteTeam.message` is in the approved table as «Se borrarán también sus {{players}} jugadores y sus {{matches}} partidos. No se puede deshacer.»; D3-2 recommends different text and four plural keys, and D3-1 recommends two new keys (`matches.item.sides`, `matches.item.score`). The plan says new keys go to the spec's table first (Specifier, Fernando's approval), but `tasks.md` gives T071 and T077 no gate or owner for it, and the rule "a text not in the spec's table stops the task" would only fire in phase 6. Fix: state in the D3 rules that once Fernando answers D3-1 and D3-2 the Specifier adds the rows (dated) before T071 and T077 start, and that T077's test titles carry RF-015 with the final wording. Checked: none of the new keys exists in `src/i18n/es.json` today and none contradicts an existing one (list below).

### Minor

- **M-1 · `MatchScreen` is at the 60-line limit.** `src/app/matches/[matchId]/index.tsx` is 168 lines (fine) but `MatchScreen` runs lines 98–153 (56 lines). T064 adds the question dialog mount and T072 the «Editar» button in the header and the body, which will pass 60. T064 and T072 say "no function passes 60" but name no extraction; name one now (for example a `MatchHeaderButtons` component for the header and a `MatchQuestions` mount that `useMatchActions` already returns as `dialog`).
- **M-2 · The `match-form.tsx` prop type will probably not accept both drafts (T072, T095).** `StoreApi<NewMatchDraftState>` is not assignable to `StoreApi<MatchFieldsState>` because `setState` is contravariant. The plan already hedges with plain props and a Deviation. A third option avoids the Deviation: type the prop as the read-only part (`Pick<StoreApi<MatchFieldsState>, "getState" | "getInitialState" | "subscribe">`), which `useStore` accepts and which is covariant. I could not run `tsc` to confirm.
- **M-3 · Hidden product decisions, not marked `[DOUBT]`.** The plan decides, without a question, where «Todos los partidos» goes (a button next to «Nuevo equipo», always shown), that «Borrar equipo» lives on the edit-team form and «Borrar partido» in the match details, that a player row opens the player screen, and that a tap is ignored while a question is open. None contradicts the spec (RF-015, RF-029 and RF-074 do not say where), but rule 6 asks for doubts on whatever is not written. Suggest adding them to D3-3 so Fernando approves them knowingly.
- **M-4 · D3-3 has no stated alternative** (D3-1, D3-2, D3-4 and D3-5 do; D3-6 has only the recommendation). The D3-1 to D3-5 doubts are otherwise well formed, with a recommended option and the tasks that carry them; the sixth (D3-6, process) is in `plan.md` and T079 as well. No `[DOUBT]` is open in `spec.md`, and none is hidden in the D3 part of `plan.md` or `tasks.md` beyond M-3.
- **M-5 · Behaviour with a question pending is specified only for `tapCell` and `openCellMenu`.** `publish` sets `pending: null`, so `undo()`, `addOvertime()`, `removeLastOvertime()` and the call-up actions would silently close an open question if called. The dialog is modal, so the interface cannot reach them, but the store does not say so. One sentence and one scenario in T062 (what those actions do while `pending` is set) closes it.
- **M-6 · T077 shows a flash of «No se ha encontrado».** `deleteTeam` closes the open team in the squad store, and both `edit.tsx` and the team screen below render `NotFound` when `team === null` before `router.dismissAll()` runs. Say in T077 which comes first, or test that the dialog and the form do not unmount before the dismiss.
- **M-7 · T066 names its static test loosely.** It says "the `tests/e2e/us3-*` test that reads that step": it is `tests/e2e/us3-journeys.test.ts:27` ("RF-042 RF-055: ... the sixth tap changes nothing and shows nothing"), and `e2e/us3-planning.yaml` lines 118–119 carry the comment "arrives in D3". Name both.
- **M-8 · Small wording.** The list "Already in `es.json` and reused: ... `match.*`" includes `match.delete`, which is new and is listed as new in the same paragraph; say "the `match.field.*` and time keys". The intro of `tasks.md` and the D3 rules say T093 to T097 are "pending approval by Fernando"; once approved, record it in "Approved by" as plan.md line 197 says.

### Checks with no finding

1. **IDs and coverage.** Every RF and E written on a D3 task line exists in `spec.md` (RF-001 to RF-088 and E-001 to E-033 are defined; none retired, none duplicated). Acceptance criteria: US5 1 and 3 (T062, T064, T066; E-011, E-012), 2 (T097, T064), 4 (T062, T064; E-013), 5 (T063, T065), 6 (T093, T064, T065, T096 for the confirmations, T066); US6 1 (T067 to T069, T071), 2 (T072, T095), 3 (T096), 4 (T070, T096; E-016), 5 (T096, T073; the RF-082 criterion is written as a scenario); US7 1 and 2 (T074 to T076, T078), 3 (T077, T078). Every spec requirement of the three stories appears on some D3 task or, for RF-011, RF-012 and RF-077 to RF-081, on T079 and T094 (their tests are D2's). D3 examples: E-011 to E-013 (T062, T064, T066), E-016 (T068, T070, T096, T073), E-018 (T074 to T076, T078), E-019 (T071, T073), E-023 (T069, T071), E-026 (T097, T066), E-027 (T066), E-032 (T069, T072, T073, T095). RF-009, RF-055, RF-085 on the US5 tasks and RF-082, RF-085 on the US7 tasks, as the Deviations row says. Coverage is not lowered: no RF or E lost a task, and the E-026 and E-027 moves match the 2026-11-12 Deviations row.
2. **Order.** The order line in `tasks.md` (T062, T097, T063, T093, T064, T065, T066, T094; T067, T068, T069, T095, T070, T071, T072, T096, T073; T074 to T078; T079) equals the order in the file and in `plan.md` "How"; only I-1 breaks a dependency. Mutation: T067 is the only D3 task that changes `src/domain/` (a new `match-order.ts`, which imports only the domain), so rule 1 is right; `cell-menu.ts`, `marking.ts` (`replaceableStarters`, `replaceStarter`, `markSub`, `removeMark`) and `undo.ts` already have what T062, T063, T097 and T070 call.
3. **Layers.** `ui` imports only state and types (`match-questions.tsx` reads `pending` and the view; `match-form.tsx` takes a store type from `src/state`); `state` imports only `domain` and `data` (the new slice files, `matches-store.ts`, `match-details-draft.ts`, `squad-player-actions.ts`, `squad-team-deletion.ts`) and none imports `react-native`; `app` reaches data only through `app-stores.ts`; `data` repositories take Drizzle only. No domain function is imported by `ui` or `app`. Constitution check: 1 (the only refusal is the sixth X), 2 (every removal goes through a confirmation), 3, 4 (read first, write last, D3 rule 2), 6 (`mode` dropped), 7, 10 to 19: met. No new dependency: `react-native-gesture-handler` `~3.3.0` is in `package.json` and in the plan's table; `react-native-reanimated` 4.7.1 and `react-native-worklets` 0.13.0 are installed but, as the plan says, not imported in `src/` (nothing in `src/` or `tests/` imports gesture-handler yet), and T065 stops and asks if its docs require them. Security: T079 lists gesture-handler, the deletions, the new routes and SEC-T061-4.
4. **Claims about the current code, all true:** `match-session-store.ts` 101 lines, `match-session-call-up.ts` 185, `match-session-marks.ts` 106 (it has the comment "In D2 the questions and "unchanged" change nothing" at line 26 and its own copy of the read, write and publish in `tap`), `match-view.ts` 87 (no `formatOptions` or `replaceableStarters` yet; `src/state/format-options.ts` exists), `squad-store.ts` 171, `match-form.tsx` 81 (it already takes `format` and `onFormatChange` as props and takes the draft as `NewMatchDraft`), `new-match-draft.ts` 193 (so moving the field types out helps), `grid-cell.tsx` 66, `choice-dialog.tsx` 88 (confirm mode only, `onRequestClose` empty), `_layout.tsx` 65. `screenOptionsFor` has 7 `if` and a default, so complexity 8; three more routes make 11, above the limit of 10, so the table in T071 is needed. Estimated sizes (about 130, 50, 50, 130, 70, 70) stay under 250; `src/app/matches/[matchId]/index.tsx` goes from 168 to about 200 (but see M-1). The existing helpers the plan reuses exist: `useOpenRouteTeam` with `"every-focus"` and `"if-another"`, `FormScroll`, `tests/app/form-scroll.keyboard.test.tsx`, `tests/app/team-forms.render-updates.test.tsx`, `getTeam`, `listPlayers`, `saveCellChanges`, and the schema's `onDelete: "cascade"` on teams, matches, call-up entries and marks, with `PRAGMA foreign_keys = ON` set in `database.ts` and in the test database. `PlayerForm` has no initial values yet; T076 lists `player-form.tsx` for that change.
5. **Texts.** New keys the D3 tasks use: `grid.subOrStarter.question`, `.sub`, `.starter`; `grid.chooseReplaced.title`; `grid.removeXReminder.message`, `.removeAnyway`; `grid.cellMenu.starter`, `.sub`, `.remove`; `confirm.formatChange.title`, `.message`, `.confirm`; `confirm.deleteMatch.title`, `.message`, `.confirm`; `confirm.deleteTeam.title`, `.message`, `.confirm` (and, if D3-2 is accepted, `.players_one`, `.players_other`, `.matches_one`, `.matches_other`); `confirm.deactivatePlayer.title`, `.message`, `.confirm`; `matches.allTitle`, `matches.empty`; `team.matches`, `team.delete`; `match.delete`; `player.deactivated`, `player.deactivate`, `player.reactivate`; and, if D3-1 is accepted, `matches.item.sides`, `matches.item.score`. All of them except the D3-1 and D3-2 additions are rows of the spec's approved table with the same keys and Spanish text; none is in `es.json` now; none duplicates or contradicts an existing key (`matches` has `new`, `team` has `players`, `match` has `field.*` and the time keys, `confirm` has `removeFromCallUp` and `removeOvertime`, `player` has `field.*`). Reused and present: `common.cancel`, `common.save`, `common.edit`, `format.option`, `grid.cell.*`, `notFound.message`, `error.saveFailed`. The menu title in D3-5 reuses `grid.cell.starter` and `grid.cell.sub`, so it needs no text. Plural keys are compatible with the typed keys in `src/i18n/i18next.d.ts` (the key without the suffix is typed).
6. **Process.** Nothing is ticked: 97 top-level tasks, 70 ticked, the 27 unticked being T057, T060, T061, T092, T062 to T079 and T093 to T097; no `[x]` line is in the D3 section, so the traceability script (it reads only ticked lines while the spec is "In progress") would pass and its result is unchanged. At the start of this session the working tree showed only `plan.md` and `tasks.md` modified, and I changed nothing but this section of `review.md`; `spec.md`, `docs/`, `src/` and the scripts are untouched. The task count in the constitution table (97) is right. The Deviations row of 2026-11-21 is complete and marked "Pending: Fernando"; the other new rows are also consistent with `summary.md` as the Planner says (not re-read line by line).

### Not verified

- `npx prettier --write` on this file: not run (no shell). The section uses plain lists and headings, with no tables, to keep the formatting stable; run `npx prettier --write specs/001-planificador-v1/review.md` before committing.
- `tsc` assignability of the two drafts to `MatchFieldsState` (M-2), the gesture-handler 3.3 API and the Expo Router SDK 58 calls (`dismiss(2)`, `dismissAll()`), which the plan leaves to T065, T096 and T077, and the real hour estimates of I-3.
- The Maestro limits quoted in rule 8 (taken from the D2 record, not re-run).

## D3 plan review, second pass · 2026-11-21

Reviewer subagent, same session, reading the Planner's second version of `plan.md` and `tasks.md`. No shell again: prettier, `tsc` and the traceability script were not run (the orchestrator runs prettier).

### Verdict

**No blocking finding.** All of I-1 to I-5 and M-1 to M-8 are fixed. The new work adds 1 important finding (N-1, size of T062) and 3 minor ones (N-2 to N-4). The plan can go to Fernando once N-1 is settled; ADR-006 and the answers to D3-1 to D3-7 are his, and the gates before T062, T071 and T077 are correctly stated.

### First-pass findings: status

- **I-1 fixed.** T069: "after its time is cleared in the database with `updateMatchDetails` (T068) the next load shows no time (the details screen half of E-032 is T095 and T072)". T095: "open a draft, change the format in the database with `changeMatchFormat` (T068), then `save()` ... the same through the session's `changeFormat` is proved in T070 and on the screen in T096". The order line is now T067, T068, T069, T095, T070, T098, T071, T099, T072, T096, T073, equal to the file order and to `plan.md`.
- **I-2 fixed.** Rule 10 and T062's "Existing tests updated here" name `match-session-store.tap.properties.test.ts` and `match-session-store.undo.properties.test.ts` (and the comment at line 54), keeping them meaningful by answering or cancelling each question; new T098 is the whole-session property ("RF-055 RF-057: no sequence of session actions leaves a column with more than 5 X"), with the answers, the menu, `changeFormat`, undo and a reopen step. I checked its premises: Stryker only mutates `src/domain/**`, `tests/setup/fast-check.ts` sets 1,000 runs and `fast-check-mutation.ts` 100, and T098 depends only on T062, T097, T063 and T070, which come before it.
- **I-3 fixed.** T071 is now the list of every match, its item, the button and the options table; the team's matches are T099 (after T071, using T069's `loadTeam` and T071's item). Rule 12 adds "A task that runs over three hours is split ... recorded in Deviations". See N-1 for the one task that grew.
- **I-4 fixed as a proposal.** Rule 13 and `plan.md` "ADR-006 (proposed, pending Fernando)": five glossary rows (`PendingQuestion`/`pending`, `replaceableStarters`, `MatchFieldsState`/`MatchFieldsStore`, `MatchDetailsDraft`/`createMatchDetailsDraft`, `compareMatches`), applied in one documentation commit before T062; "Not written in `docs/decisions/` and not applied to `docs/architecture.md` yet". The number is free (ADRs 001 to 005 exist).
- **I-5 fixed.** Rule 14: the Specifier adds the chosen keys and, if D3-2's recommendation is chosen, the changed `confirm.deleteTeam.message` and its four plural keys to the spec table before T071 and T077; both tasks carry "Before it starts: the text gate of D3 rule 14".
- **M-1 fixed.** T072 moves the header content to `MatchHeaderButtons` and the body actions to `MatchBodyActions` and requires `MatchScreen` and both components under 60 lines.
- **M-2 fixed, and the claim holds.** T095 defines `MatchFieldsStore = Pick<StoreApi<MatchFieldsState>, "getState" | "getInitialState" | "subscribe">`, checked by a type-level test with the plain-props fallback if `tsc` refuses. By reading the types: `getState` and `getInitialState` are covariant, and `subscribe` takes a listener, so a store of the larger `NewMatchDraftState` is assignable under `strictFunctionTypes`; zustand 5 exports the same `ReadonlyStoreApi` shape for `useStore`. Not confirmed with `tsc`.
- **M-3 fixed.** Rule 11 and D3-3 list the five placements (Editar, Todos los partidos, the two deletions at the bottom, the player row, the titles).
- **M-4 fixed.** D3-3 has an alternative; D3-6 has one too ("close D2 first").
- **M-5 fixed.** New `[DOUBT]` D3-7 with a recommendation and an alternative, and a clause in T062's "Done when" and "Odd data" (undo, overtimes and call-up actions return `unchanged` while a question is open). T064 carries D3-7.
- **M-6 fixed.** T075: `deleteTeam` "does not clear the open `team`"; T077: a `renderRouter` test that `notFound.message` never appears during the sequence.
- **M-7 fixed.** Rule 10 names `e2e/us3-planning.yaml` lines 118–119 and `tests/e2e/us3-journeys.test.ts` line 27.
- **M-8 fixed.** T072 now says "the `match.field.*` keys and the time keys".

### New findings

- **N-1 · Important · T062 has grown past a plausible three hours.** After the first review it also edits `match-session-undo.ts` and the overtime and call-up actions for the D3-7 guard, adds a third test file (`questions.blocked`), and rewrites two fast-check properties (with their models and generators) besides `tap.test.ts`. On top of the original `commit`, `pending`, `questions` and `marks` changes, that is 4 new source files, 3 edited slices, 3 new test files and 3 rewritten ones. Rule 12 says T062 fits only with `it.each`, but the property rewrites are not table work. Suggest moving the D3-7 guard and its `blocked` test, and the two property updates, to a new task right after T062 (for example T100, which T064 and T098 follow), or record in "Deviations" an estimate that shows it fits. `match-session-call-up.ts` (185 lines today) gains the guard; keep it under 250.
- **N-2 · Minor · T098 cannot be red first.** It is tests only over existing code, so it passes at once, which AGENTS.md phase 6 ("checks that they fail for the right reason") does not cover. Say so in T098 and require a mutation check by hand (for example, temporarily lifting the 5 X limit in the store, which must fail the property) before the commit.
- **N-3 · Minor · `deleteTeam` leaves a stale open team.** With T075's change the squad store keeps `team` pointing at a deleted team until the next `openTeam`. Add one scenario in T075 that `addPlayer` and `updatePlayer` after `deleteTeam` write nothing and return `saveFailed` or `unchanged` (the foreign key stops it), and update `plan.md` line 943 if it still says the store closes the team.
- **N-4 · Minor · wording.** `plan.md`'s constitution check says 99 tasks (correct: 99 top-level tasks, 70 ticked); rule 1 of the D3 rules lists T062–T066, T093, T094 and T097 as not touching `src/domain/` but not T098, T099 and T063 (none touches it either). Add them for completeness.

### Checks with no new finding

- **IDs.** Every RF and E on T098 (RF-055, RF-057, RF-086) and T099 (RF-057, RF-075, RF-082, RF-083, E-019, E-023) exists in `spec.md`; T071 lost RF-075 and E-019 to T099, and both are still on a task. Coverage of the D3 criteria is unchanged. No new key in T098 or T099 (`team.matches` and `matches.empty` are in the spec table and not yet in `es.json`; `team.players` exists). The new `[DOUBT]` and ADR names (`MatchFieldsStore`, `MatchDetailsDraft`) are consistent between `plan.md` and `tasks.md`.
- **Order and layers.** T098 only imports store actions and `tests/support/`; T099 and T071 stay in `src/app` and `src/ui` and read `matches-store` through `app-stores`; `MatchFieldsStore` lives in `src/state` and is imported by `src/ui` (allowed). `match-fields.ts`, `match-details-draft.ts` and the other new state files import only `domain` and `data`. File sizes: no estimate passes 250; `team-sections.tsx` and `match-list-item.tsx` are new files.
- **Process.** Nothing is ticked: 99 top-level tasks, 70 ticked, the same 70 as before (the 29 unticked are T057, T060, T061, T092, T062 to T079 and T093 to T099). Nothing is marked approved: tasks.md says "Pending approval by Fernando", `plan.md` marks D3 and ADR-006 as pending; the `Status: Approved` of the plan header is the 2026-11-11 approval of the whole plan, unchanged. The traceability script would still pass (it reads only ticked lines). I did not re-diff `spec.md`, `docs/` and `src/`; the orchestrator's note says only `plan.md` and `tasks.md` changed.

## Codex review · docs/d3-planner-review (2026-11-21)

**All three findings were fixed in the next commit:** T062 adapts the two property tests with the behaviour change (T100 keeps only the D3-7 guards and their test); T093 re-arms its double-tap guard per stage, with a regression scenario; the approval records in `tasks.md` and `plan.md` carry Fernando's decisions of 2026-11-21, and the device checks stay pending.

Run: `scripts/review.sh specs/001-planificador-v1 origin/main < /dev/null` at commit `d2b26bc`, reviewing `git diff origin/main...HEAD`. Documentation-only D3 review. Full output: [codex-review.md](codex-review.md), which replaces the previous one. Nothing was fixed in this review and nothing was committed.

**Verdict as stated by Codex:** 0 BLOCKING, 1 IMPORTANT, 2 MINOR. No blocking finding, so the phase 8 gate is met.

| #   | Severity  | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Decision                                                          |
| --- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 1   | IMPORTANT | **T062 knowingly weakens existing properties until T100.** `tasks.md:1240` postpones adapting the random-sequence tests until T100. Once a question becomes pending, later taps stop exercising marking while the properties stay green, which conflicts with keeping meaningful tests in every task commit. Fix: adapt both properties in T062 with the behaviour change; leave the extra action guards in T100.                                                                                                           | Pending: not fixed in this review. Recorded for the orchestrator. |
| 2   | MINOR     | **T093 needs a regression for choosing across dialog stages.** `tasks.md:1285` combines the double-tap guard with content changes while `visible` stays true. The guard resets only when visibility changes, and the component scenario never presses an option after the stage changes, so T093 could pass with an unusable second stage. Fix: require a test that chooses an option, changes stage without closing and chooses again; rearm the guard per stage while still suppressing duplicate presses within a stage. | Pending: not fixed in this review. Recorded for the orchestrator. |
| 3   | MINOR     | **Approval records contradict each other.** `tasks.md:15` still says approval is pending, and the approval columns at `plan.md:1132` and `plan.md:1136` do likewise, although the plan header records Fernando's decisions. Fix: update these current status fields with the recorded approvals and dates, and keep device checks pending.                                                                                                                                                                                  | Pending: not fixed in this review. Recorded for the orchestrator. |

Codex's category results: 1. requirements, examples and scope: no additional findings; 11 RFs still lack test names, all assigned to pending D3 work. 2. Constitution, layers, conventions and glossary: no findings; ADR-006 covers the glossary additions. 3. Test integrity: findings 1 and 2, since this diff changes no executable tests. 4. Security: no findings; no runtime, dependency, permission or query changes. 5. Explanations and reports: finding 3; `summary.md` is unchanged and describes earlier deliveries. 6. Simplicity and efficiency: no findings.

Codex passed TypeScript, lint, changed-file formatting, traceability, focused and skipped-test detection and `git diff --check`. It did not rerun full verification, Jest, Stryker or native checks. GitHub access failed, so PR and CI status were not confirmed.

## Maestro of US5 on iOS and Android · T066 and F-D3-02 (2026-11-22)

Branch `001-planificador-v1-d3`. The app code of every device run is the commit `5ee3336` (F-D3-02): the first iOS runs were made before it and found the defect it fixes. The flows are uncommitted at the time of the runs and are committed with T066. Maestro 2.12.1, Release builds (`npx expo run:ios --configuration Release`, 519 s; `./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a`, 53 min 56 s with the download of Gradle and its dependencies, APK of 37 MB).

### Devices

- **iOS:** iPhone 17 simulator (iOS 27.2), Spanish.
- **Android:** phone emulator `Medium_Phone_API_37.0` (Android 17, 1080 x 2400), started with `-no-snapshot-save -no-audio`; the "System UI isn't responding" dialog dismissed with «Wait»; `MAESTRO_DRIVER_STARTUP_TIMEOUT=240000`.

### Result

| Flow                                                                                      | iOS (steps, time)        | Android (steps, time)    |
| ----------------------------------------------------------------------------------------- | ------------------------ | ------------------------ |
| `us5-subs` (E-011, E-012, E-013, E-027, RF-047, RF-053, the long-press menu, saved state) | passes, 343 steps, 351 s | passes, 343 steps, 793 s |
| `us5-undo-after-call-up` (E-026)                                                          | passes, 108 steps, 159 s | passes, 108 steps, 313 s |
| `us3-planning` (the sixth tap now opens the question and «Cancelar» closes it)            | passes, 207 steps, 214 s | passes, 211 steps, 479 s |

`us5-subs` needed five runs on iOS (the first four each found one thing below) and, on Android, two (the first lost the first tap after a cold start of the emulator: a tap by hand with `adb` opened the form, as in F-A3). The Android run of `us3-planning` has four more completed steps than the iOS one because of the platform conditions of the flow.

### Findings of the runs

- **F-D3-02 (app, accessibility, fixed in `5ee3336`).** On iOS the backdrop and the card of the question dialog were accessibility elements and merged the text of everything inside them: Maestro saw the card as one element, «Ana, P3: X, titular, Titular, Entró de cambio, Quitar, …, Cancelar», so «Cancelar» could not be found or tapped by itself, and VoiceOver could not reach it either. Fix: `accessible={false}` on both, with a Jest test on the prop (Jest cannot reproduce the merge: the Maestro run is the proof). Not seen by the Jest tests of T093 and T064.
- **The tap outside at 5%,5% (flow).** On iOS that point is inside the status bar, whose touches never reach the app, so the question did not close. The US5 flows tap the backdrop at `2%,50%` (the 24 pt margin left of the card, at mid height).
- **The choice of the replaced X (flow).** iOS exposes each option as one element, «5, Eva» (number and name merged, right for VoiceOver); the flows select it with `(\d+, )?Eva` below the title of the question. Android did not need `childOf` or `index`.
- **Environment.** A disk full (386 MB free) made the third iOS run fail after 29 s; the regenerable build outputs (`ios/`, `DerivedData` of 6.3 GB) were deleted and the app stayed installed. `pod install` needs `LANG` and `LC_ALL` in UTF-8 in this shell. The Gradle cache (`~/.gradle`) did not exist and was downloaded again (3.2 GB).

### Not covered by these runs (for T094, by hand)

The question dialog in landscape on iOS (React Native's `Modal` supports portrait by default), a possible flicker when a question closes, whether the long press yields to the horizontal scroll of the grid on a real finger, and the iPad and the Android tablet (these runs are a phone each).

## F-D3-01 · The strip under the iOS navigation header: closed without a fix (2026-11-23)

Form: `small-change-form-ios-header-strip-touches.md` (approved by Fernando, 2026-11-23, and closed the same day). Release build of `main` on the iPhone 17 (iOS 27.2). A Maestro flow of the scratchpad (not added to `e2e/`): a team with 6 and then 9 players, a match, «Convocatoria», then a tap in the middle of the first «Quitar de la convocatoria».

| Run | First row                                 | Result                          |
| --- | ----------------------------------------- | ------------------------------- |
| 1   | Under the range banner (5 in the call-up) | The tap worked: Ana was removed |
| 2   | Right under the header (no banner)        | The tap worked                  |
| 3   | Right under the header (no banner)        | The tap worked                  |

The finding of 2026-11-20 does not reproduce. Decision (Fernando, 2026-11-23, chat, «Cerrar sin arreglo»): no change of code and no merge before T072. Open check, by hand: the device pass of T079 taps the top field or button of each new modal screen on iOS (D3 rule 15 stays as a check, not as a fix). **Environment:** the Release build needs about 10 GB of free disk; two attempts failed with a full disk until the regenerable outputs (`ios/`, `DerivedData`, the CocoaPods and npm caches) were deleted.

## Maestro of US6 on iOS and Android · T073 (2026-11-24)

Flow: `e2e/us6-matches.yaml`, with its static tests (`tests/e2e/us6-*.test.ts`). It creates two teams and a match with a date and a time, marks cells, opens «Editar» and goes back, checks the list of the team and the list of every match, reopens the app (E-019), edits the details and clears the time (E-032), changes the format 8 → 4 → 8 with the confirmation and without «Guardar» (E-016), and deletes the match after confirming. The matches are reached through the lists, never through a deep link.

**Builds:** Release of `d6bf24d` (the commit of T096; the flow was not yet committed). iOS: `npx expo run:ios --configuration Release --no-bundler` on the iPhone 17 simulator (iOS 27.2), after `simctl erase` of that simulator to free disk. Android: `npx expo prebuild --platform android`, `./gradlew assembleRelease`, installed on the Medium_Phone_API_37.0 emulator with the animations off. Maestro 2.12.1.

| Platform | Run     | Result                                                                                                                     |
| -------- | ------- | -------------------------------------------------------------------------------------------------------------------------- |
| iOS      | 1       | Failed at «Editar»: the home field read «ÁguilastRival», the two names had run together                                    |
| iOS      | 2       | Failed after «Guardar» of the details: the list showed «Rivales – Rival», the away name had been typed into the home field |
| iOS      | 3       | Passed, 287 steps, 5 min 33 s                                                                                              |
| Android  | 1 and 2 | Failed on the first tap: the emulator showed «System UI isn't responding» after the cold boot; dismissed with «Wait»       |
| Android  | 3       | Passed, 294 steps, 11 min 8 s                                                                                              |

**Fixes to the flow (none to the app):** on iOS a single-line field must be closed with «Enter» before the next field is tapped, because the tap landed on the keyboard or on the same field. The time is checked up to «12:00» on iOS and as 18:30 in the real dialog on Android (decision of 2026-11-20).

**Not covered:** a tablet, a phone in landscape, a real device. **Environment:** the Release build of iOS needs about 10 GB of free disk.

## Maestro of US7 on iOS and Android · T078 (2026-11-24)

Flow: `e2e/us7-squad.yaml`, with its static tests (`tests/e2e/us7-*.test.ts`). Two teams with the same name and number in both (Juan 7); a match saved before Juan's number is edited (E-018: it keeps 7, a new match shows 9, the other team still shows 7, RF-020); Ana deactivated after a confirmation that a tap outside and, on Android, Back leave open (RF-022), then «Desactivado», not offered in a new match or in «Añadir a la convocatoria», still with her marks in the saved match (RF-023); reactivated without a question and offered again (RF-024); a team deleted after its confirmation, which is gone from the list of teams and from «Todos los partidos» (RF-015). Matches are opened from the team's list, never through deep links.

**Builds:** Release of `e0b9628`. iOS: `npx expo run:ios --configuration Release --no-bundler` on the iPhone 17 simulator (iOS 27.2). Android: `npx expo prebuild --platform android`, `./gradlew assembleRelease`, installed on the Medium_Phone_API_37.0 emulator with animations off. Maestro 2.12.1.

| Platform | Run | Result                                                                                                                                                                                            |
| -------- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| iOS      | 1   | Failed after Juan's number was saved as 9: the assert of the bare number found nothing, iOS merges the row into «9, Juan»                                                                         |
| iOS      | 2   | Passed, 252 steps, 5 min 35 s                                                                                                                                                                     |
| Android  | 1   | Failed in the reactivation scene: the call-up of the new-match form starts under the fold, Ana was not on screen yet (the first tap also met «System UI isn't responding», dismissed with «Wait») |
| Android  | 2   | Passed, 257 steps                                                                                                                                                                                 |

**Fixes to the flow (none to the app):** the number is asserted with `N|.*N, Juan.*`; Ana is scrolled into view on Android. **Not covered:** a tablet, a phone in landscape, a real device. **Environment:** the iOS Release build needs about 10 GB of free disk: two attempts failed with a full disk, and the data of the iPhone 17 and iPad Pro 11 simulators were erased with Fernando's approval.

## CI of PR 25 · two tests timed out (2026-11-25)

The `verify` check of PR 25 at `1b03fab` failed with two tests that passed locally: `tests/app/new-match.time-states.android.test.tsx` (the suite took 37.7 s) and the property test of `src/ui/grid/match-grid.viewport.test.tsx` (8.1 s), both with «Exceeded timeout of 5000 ms for a test». Nothing in the behaviour failed: 4,410 of 4,412 tests passed. The same grid test had already timed out twice on the developer's machine under load (2026-11-23 and 2026-11-24). Fix: `testTimeout: 30000` in `jest.config.js`, so a slow or loaded machine does not fail a test that is only slow. No test was changed or weakened. `jest.config.js` is test configuration (D3 rule 1), so the full local Stryker run was done: 94.92 % in 5 min 41 s, `verify.sh` green (363 suites, 4,412 tests).

## Security · D3 part 2, PR 25 (T067 to T078) · 2026-11-25

Role `security`. Scope: `git diff origin/main...HEAD` at `4c2090c` (18 commits, 148 files). No source code was changed by this audit.

### Findings

| ID       | Severity | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Decision needed                                                                                                                                                                          |
| -------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SEC-D3-1 | Minor    | **Corrected on 2026-11-25 after the Codex review (finding 4).** The first text said the delete button of the match details had no guard against a second press. That was wrong: `ConfirmDialog` guards the confirm button with a synchronous `confirmed` ref, and `tests/app/match-details.delete.test.tsx` already checks that two immediate presses delete once. What remains is only the navigation after the delete: the handler ran `router.dismiss(2)` whatever the result, and `dismiss(2)` assumes the usual stack. That is the real defect and Codex found it as blocking finding 1: it is fixed as F-D3-03. | Fixed (F-D3-03).                                                                                                                                                                         |
| SEC-D3-2 | Info     | Ownership of a write is enforced in the screens and the stores, not in the repositories: `deleteMatch`, `deleteTeam`, `updatePlayer` and `setPlayerActive` in `src/data/` act on any id they receive. This is acceptable because the ids come from route parameters parsed by `parseMatchId`, `parsePlayerId` and `parseTeamId`, the screens compare them with the open session or team before drawing, and the squad store re-reads the open team's players and returns `unchanged` for a player that is not in it (`saveToPlayer`). No screen of another team or match can reach them.                              | None. The rule is already in `docs/security.md` (no route writes on open, ids parsed). If a future route calls a repository with an id that does not come from an owned screen, recheck. |
| SEC-D3-3 | Info     | After `deleteMatch` the match session store stays open for the deleted match until the grid unmounts (`router.dismiss(2)`, whose unmount closes the session). Until then, a mark would fail on the foreign key and the grid would show the save-error banner; no row is created and nothing corrupts. The details screen only exists on top of its grid (it draws only while the session is open for its own match), so the grid always unmounts together with it.                                                                                                                                                    | None.                                                                                                                                                                                    |
| SEC-D3-4 | Info     | `jest.config.js` `testTimeout: 30000` is test configuration only (not in the app bundle) and does not touch dependencies, permissions or CI permissions. `tests/setup/gesture-handler.ts` is not in this diff. A hung test now fails after 30 s instead of 5 s; Stryker has its own timeout.                                                                                                                                                                                                                                                                                                                          | None.                                                                                                                                                                                    |

No blocking and no important finding.

### What was checked

- **Dependencies and configuration:** `git diff origin/main...HEAD` on `package.json`, `package-lock.json`, `app.json`, `app.config.js`, `.github/`, `scripts/`, `plugins/` and `osv-scanner.toml` is empty. Only `jest.config.js` changed (4 lines). `app.json` still has `allowBackup: false`, the scheme `planificadorperiodos` and the blocked permissions. No new dependency, permission or native code.
- **Tools** (the ones `scripts/verify.sh` runs, not the full verify): `npm audit --omit=dev` with `scripts/check-npm-audit.mjs`: no unapproved high or critical advisory. `osv-scanner scan source --lockfile=package-lock.json`: no issues (9 filtered by the 7 approved exceptions, which expire on 2027-02-08 and 2027-02-10). `gitleaks git --redact --no-banner`: no leaks in 259 commits. `semgrep` (`p/typescript`, `p/react`, `p/secrets`) over `src` and `scripts`: no findings.
- **Data layer** (`match-repository.ts`, `match-list-repository.ts`, `player-repository.ts`, `team-repository.ts`, `records.ts`): every query is a Drizzle builder with bound parameters (`eq`, `and`, `gt`, `inArray`, `count`, `innerJoin`); no `sql` template, no string concatenation. `updateMatchDetails` and `updatePlayer` pick each field by name, so extra properties never reach the row, and none can change the team, the format or the overtime count. `changeMatchFormat` runs the format update and the mark delete in one `db.transaction`, with the subquery of the match's own call-up entries, so only that match's period marks above the new count go and overtime marks stay; the CHECK of the table refuses a format outside 4, 6 and 8. `deleteMatch` and `deleteTeam` are one statement each and rely on `PRAGMA foreign_keys = ON` (`database.ts` line 21) and the `onDelete: "cascade"` references of the schema (players, matches, call-up entries, marks), so they are atomic. `countTeamContents` only reads. The repositories import only Drizzle and the data layer's own files (the single `@/domain` import in `src/data/` is a type, in `grid-repository.ts`, from before D3). `src/app/` and `src/ui/` import nothing from `@/data`, `drizzle-orm` or `expo-sqlite`.
- **Navigation:** the new routes `matches/index`, `matches/[matchId]/edit` and `teams/[teamId]/players/[playerId]` parse every param with `parseMatchId`, `parseTeamId` and `parsePlayerId` (canonical positive integers only) and draw `NotFound` for `null`. The details screen draws only while the session is open for its own match (`status === "open" && view.matchId === id`) and its draft reads the match, never writes on open; as the first route of a restored stack or a deep link it shows `NotFound`. The player screen draws only a player whose `teamId` equals the route's team. No route calls a write on open: the writes are `Guardar`, the confirm buttons and «Reactivar» (a tap on a button; it asks nothing by design, RF-024, and is reversible). The deep links `planificadorperiodos://teams/1/edit` and `.../matches/N` only draw a form or open a read; nothing is deleted by arriving. After a delete the screens leave with `router.dismiss(2)` (match), and `router.dismissAll()` or `router.replace("/")` when the stack has nothing to dismiss (team); a stale route to a deleted team or match draws `NotFound`.
- **Destructive actions:** deleting a match, deleting a team, changing the format and deactivating a player all go through `ChoiceDialog` in confirm mode, and the store call is made only from the confirm handler. «Borrar equipo» reads the counts first and opens nothing when the read fails (no guess); every confirm button is guarded against a second press by the synchronous `confirmed` ref of `ConfirmDialog` (corrected on 2026-11-25 after the Codex reviews: this section first said the match delete had no guard; SEC-D3-1 is only about the navigation after the delete, fixed as F-D3-03). «Cancelar» closes the dialog without writing; a tap outside it and Android Back do not close it (RF-015, RF-022, RF-029, RF-039). The format change does nothing when the chosen format is the current one, and a read or write that throws publishes nothing.
- **Logging and egress:** in the 37 non-test `.ts` and `.tsx` files of `src/` that D3 changed, there is no `console`, no `fetch`, `XMLHttpRequest`, `WebSocket` or `EventSource`, no `expo-linking` or `Linking`, no `AsyncStorage`, no `persist` or `devtools`. The only two `throw new Error` are fixed strings with no data («Unknown format in the database», «Unknown default format in the database»), and every `catch` swallows the error without logging it. The names of children and teams appear only in dialog titles and lists, drawn by the UI; `interpolation.escapeValue: false` is the usual setting for React Native (no HTML).
- **E2E flows** (`e2e/us6-matches.yaml`, `e2e/us7-squad.yaml`): invented names and a clean install (`clearState: true`); no token, URL or key; matches are reached through the lists, not through deep links.

### Could not be checked

- The real `expo-sqlite` driver on a device or simulator: the transaction and the cascades are proved with `better-sqlite3` in Jest (and `foreign_keys = ON` is set in `database.ts`), the same as for earlier tasks. The Maestro runs of T073 and T078 on iOS and Android exercise the deletes end to end (the deleted team and match disappear from the lists), which covers it in practice.
- The behaviour of `router.dismiss(2)` when the count is larger than the stack (SEC-D3-1) was read from the code, not run.
- Release-only items stay as in the earlier audits (SEC-T061-1, SEC-T061-2 and SEC-T061-5): the `INTERNET` block through `eas.json`, the dev-client residue in the release manifest and `Info.plist`, MobSF, `ITSAppUsesNonExemptEncryption`, the renewal of the osv exceptions before 2027-02-08.

### Verdict (Security, D3 part 2)

No blocking and no important finding; one minor (SEC-D3-1, optional) and three informative notes. The change adds no dependency, permission, network call or log of children's data, keeps every write behind a button and a confirmation, and keeps the data layer parameterised and transactional. The audit list of `docs/security.md` holds for this diff.

## Codex review · D3 part 2, PR 25 (2026-11-25)

Source: `specs/001-planificador-v1/codex-review.md`, run with `scripts/review.sh specs/001-planificador-v1 origin/main` on commit 5793d2b (diff `origin/main...HEAD`, reviewed through 3048082).

Verdict: **not approved**. Counts: 2 BLOCKING, 1 IMPORTANT, 1 MINOR. Status: all four fixed on 2026-11-25 (below); a second Codex run on the fixed branch follows.

**Fixes of 2026-11-25** (tests first, red then green; `verify.sh` and the second Codex run are recorded below this list):

- **F-D3-03 (finding 1, RF-029).** `src/ui/leave-deleted.ts` reads the real stack with `useRootNavigationState` and pops every route of the deleted match: `dismiss(n)` when something sits below them (the team or the list), and `dismissAll()` plus `replace("/matches")` when the grid is the root. It navigates only when the delete is `saved`. **Decision for Fernando to know:** a restored stack with the grid as its root ends on the list of every match (`/matches`), not on the list of teams; four existing tests of the deletion open from a root grid and pin a screen that needs no squad store.
- **F-D3-04 (finding 2, RF-023 RF-032).** `addToCallUp` revalidates the player's current activity before writing and answers `unchanged` for a player deactivated after the session opened; a new session action `refreshCandidates()` (called on focus of the call-up screen) rebuilds the candidates without touching Undo; the new-match draft has `refreshPlayers()` (called on focus of the form: deactivated players leave, the coach's deselections, format and typed fields stay) and `create()` re-reads the squad and, if it cannot, answers `saveFailed` and writes no match.
- **F-D3-05 (finding 3, RF-015).** Deleting a team always ends on `/`: `leaveDeletedTeam` does `dismissAll()` when the list is the root, and `dismissAll()` (if more than one route) plus `replace("/")` otherwise.
- **Finding 4.** The SEC-D3-1 row of the Security section was corrected (the double press was guarded; the defect was the navigation, fixed as F-D3-03) and the line of `docs/security.md` follows.

Findings, copied from Codex:

1. **BLOCKING · RF-029 · Deleting a match can leave its deleted grid open.** `src/ui/match-details-actions.tsx:48`. Opening `/matches/1` directly, then Edit, then confirming deletion: `dismiss(2)` keeps the root grid mounted, so its session stays open. A stack with two details screens also leaves the deleted grid behind. Suggested fix: explicitly close the session and remove every route of the deleted match, with a list fallback; add regressions for both stack shapes.

2. **BLOCKING · RF-023, RF-032 · A retained session can add a deactivated player.** `src/state/squad-player-actions.ts:107`. Open a match with an active player outside its call-up, push the player's edit route, deactivate them, return: the cached `playersToAdd` still offers them and `addToCallUp` checks existence but not `isActive`, so the add succeeds. A retained new-match draft also saves its stale selection. Reproduced on the migrated SQLite test database. Suggested fix: refresh candidates without clearing Undo or form edits, and revalidate current activity before adding players or creating a match; test deactivation after opening the session or draft.

3. **IMPORTANT · Team deletion can strand the app on a deleted root route.** `src/app/teams/[teamId]/edit.tsx:39`. Opening `/teams/1` directly, Edit, then delete: `canDismiss()` is true but `dismissAll()` keeps `/teams/1`, which becomes a root NotFound screen with no previous screen, so the planned return to the teams list does not happen. Suggested fix: make deletion explicitly end at `/`, removing the deleted team's routes; add a regression starting at the team route.

4. **MINOR · SEC-D3-1 · The security report wrongly says double confirmation is unguarded.** `specs/001-planificador-v1/review.md` (Security, D3 part 2, line ~1681). `ConfirmDialog` has a synchronous `confirmed` ref, and an existing test already checks that two immediate presses delete once. Suggested fix: correct the finding and its prose; describe any extra handler guard as optional defence.

Codex also reported no additional findings for scope, architecture, constitution, glossary, tests (no deleted, skipped or weakened assertions), security, explanations, or simplicity. Checks that passed: TypeScript, ESLint, traceability, focused/skipped-test checks, final formatting. Jest was blocked by cache-write permissions, so full verification was not rerun. Device checks remain pending. No files were changed by Codex.

Open items for the orchestrator: the severity of finding 3 is recorded as IMPORTANT in the Codex file; no reclassification was made.

**Verification after the fixes (2026-11-25):** `verify.sh` green (369 suites, 4,433 tests), full local Stryker run (`tests/support/` changed): 94.92 % in 5 min 28 s.

## Codex review, second run · D3 part 2, PR 25 (2026-11-25)

Source: `specs/001-planificador-v1/codex-review.md`, run with `scripts/review.sh specs/001-planificador-v1 origin/main < /dev/null` on commit 31322a0 (branch `001-planificador-v1-d3` against `origin/main`, review dated 2026-11-25 10:12).

Verdict: **not approved**. Counts: 1 BLOCKING, 0 IMPORTANT, 1 MINOR. Status: open, pending fixes in phase 6.

Findings, copied from Codex:

1. **BLOCKING · RF-029 · Match deletion leaves earlier, noncontiguous routes behind.** `src/ui/leave-deleted.ts:64`. With the stack `/ → /matches/1 → /matches → /matches/1 → /matches/1/edit`, deleting match 1 dismisses only the final two screens. The earlier `/matches/1` remains; Back reaches the deleted match's route. This contradicts the deletion cleanup required by `docs/security.md` and leaves F-D3-03 incomplete. Reproduced using the real helper and installed StackRouter. Suggested fix: check the entire stack for matching routes and remove all of them, or reset to a safe list when an earlier occurrence exists. Add a `renderRouter` regression for this stack.

2. **MINOR · SEC-D3-1 · The security report retains incorrect confirmation claims.** `specs/001-planificador-v1/review.md:1694`. The paragraph still says match deletion lacks a double-press guard and that outside taps close confirmations. `ConfirmDialog` guards confirmation synchronously and ignores outside taps and Android Back. Suggested fix: correct this paragraph to match the implementation and the amended SEC-D3-1 finding.

Category results (Codex):

| Category                                       | Result                                                                                                   |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| RF/E implementation, coverage and scope        | Finding 1; all RF/E IDs have test references. No unrelated feature additions found.                      |
| Constitution, layers, conventions and glossary | No additional findings.                                                                                  |
| Test integrity                                 | No deleted, skipped or weakened assertions found. Finding 1 needs regression coverage.                   |
| Security                                       | Navigation issue in finding 1. No additional network, logging, query, dependency or permission findings. |
| Explanations and reports                       | Finding 2.                                                                                               |
| Simplicity and efficiency                      | No findings.                                                                                             |

Validation (Codex): TypeScript, ESLint, changed-file formatting, traceability and focused/skipped-test checks passed. 379 tests across 33 domain/data/state suites passed with cache writes disabled. Full verification and UI tests were not validated in this environment; device checks remain pending. No repository files were changed by Codex.

Open items for the orchestrator: none recorded by Codex beyond the two findings above. The MINOR finding is a correction to this file's own Security section; the BLOCKING finding must be fixed (phase 6) before closing.

**Fix of the second run, finding 1 (F-D3-03b, 2026-11-25).** `leaveDeletedMatch` in `src/ui/leave-deleted.ts` now counts the routes of the deleted match in the whole stack: with only the contiguous block at the top and something below it, it keeps `dismiss(count)`; with earlier occurrences (for example `/ → /matches/1 → /matches → /matches/1 → /matches/1/edit`) it empties the stack with `dismissAll()` and `replace("/matches")`, so no route of the match is left and Back never reaches it. Tests first: `tests/app/match-details.delete.earlier.test.tsx` (3 stacks, 6 tests). Finding 2 (the SEC-D3-1 paragraph) was corrected as shown above. The finding 3 of the first run (team deletion) stays fixed as F-D3-05 and its tests pass; the second Codex run did not repeat it. A third Codex run follows.

## Security D3 part 1 (T062–T066) · 2026-11-25

Role `security`. Scope: `git diff 866d988 9f20708` (PR 24 merged, last task commit T066), limited to T062–T066 and the tasks done between them (T100, T097, T063, T093, F-D3-02): 74 files, of which 20 non-test `src/` files, 8 files under `tests/support/` and `tests/setup/`, two Jest configs and two Maestro flows. No source code was changed by this audit.

### Findings

No blocking, no important and no minor finding. Four informative notes.

| ID         | Severity | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Decision needed                                                                                                                                         |
| ---------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SEC-D3P1-1 | Info     | `react-native-gesture-handler` is imported in `src/` for the first time (`grid-cell.tsx`: `GestureDetector`, `useLongPressGesture`; `_layout.tsx`: `GestureHandlerRootView`). It is not a new dependency: `~3.3.0` was already in `package.json` (since the template) and recorded in `plan.md` rule 10 ("No new dependency"), and `package.json`, `package-lock.json` and `app.json` are unchanged in the diff. MIT, Software Mansion, installed version 3.3.0 (published 2026-11-16), single copy in the tree (also used by `expo-router` and `react-native-drawer-layout`). Its Android manifest is empty (`<manifest/>`, no permission), and its `android/`, `apple/`, `shared/` and `src/` code has no network or `java.net` use. The callbacks run on the JavaScript thread (`runOnJS: true`) and `react-native-reanimated` and `react-native-worklets` are still not imported in `src/`, as the plan says. | None.                                                                                                                                                   |
| SEC-D3P1-2 | Info     | The question and menu dialog (`choice-dialog-question.tsx`, `match-questions.tsx`) is a pure view of `pending`: the store, not the dialog, decides what each answer does. An answer acts only when the pending question is of its own kind and asks the domain again (`answer`, `chooseOption`, `chooseReplaced`); an entry id that is not a starter of the column, or a menu choice the domain does not accept, returns `unchanged`. Cancelling (button, backdrop tap or Android Back) always goes through `cancelQuestion` and writes nothing. One thing to know, only about availability: the dialog's `chosen` guard is reset when `visible` or `stage` changes, so an answer that leaves the same question open would lock its options until «Cancelar»; no reachable path does it (a stale or invalid choice needs a key the dialog never offers, and the other answers close the question).                | None. A future answer that keeps the same question open must change `stage`.                                                                            |
| SEC-D3P1-3 | Info     | `tests/setup/gesture-handler.ts` (loaded for every Jest test through `setupFilesAfterEnv`) mocks two internal paths of the package (`lib/module/GestureHandlerRootViewContext` and `v3/detectors/HostGestureDetector`). It is test configuration only, outside the app bundle, and `jest.stryker.config.js` clears it for the domain run. It depends on the package layout, so a minor upgrade of gesture-handler may break the tests (a visible failure, not a silent one).                                                                                                                                                                                                                                                                                                                                                                                                                                      | None. Recheck the mocks when gesture-handler is updated.                                                                                                |
| SEC-D3P1-4 | Info     | `docs/security.md` "Audit of each change" has no line for the question dialog or the long press. They add no new control (no write on open, no route, no deletion: a long press only asks), so the existing lines hold. If Fernando wants the pending-question rule written down ("while a question is open nothing else acts, and a question is never a write"), it is a one-line documentation change for the Planner or the orchestrator.                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Optional: add that line to `docs/security.md`; I did not, because this role does not edit the documents outside `review.md` for a change without a gap. |

### What was checked

- **Dependencies and configuration:** `git diff 866d988 9f20708` on `package.json`, `package-lock.json`, `app.json`, `app.config.js`, `plugins/`, `.github/`, `scripts/` and `osv-scanner.toml` is empty; only `jest.config.js` and `jest.stryker.config.js` changed (test configuration, 2 lines each). `android.allowBackup: false`, the backup plugin, the blocked permissions and the link scheme are therefore as in the earlier audits. No new permission, native module or config plugin.
- **Tools** (the ones `scripts/verify.sh` runs, not the full verify): `npm audit --omit=dev --json` through `scripts/check-npm-audit.mjs`: no unapproved high or critical advisory. `osv-scanner scan source --lockfile=package-lock.json`: no issues (9 filtered by the 7 approved exceptions, all Stryker-only `qs`). `gitleaks git --redact --no-banner`: no leaks in 265 commits. `semgrep` (`p/typescript`, `p/react`, `p/secrets`) over `src` and `scripts`: no findings.
- **Egress and logs:** in the non-test files of the diff there is no `console`, `fetch`, `XMLHttpRequest`, `WebSocket`, `Linking`, `AsyncStorage`, `persist`, `devtools` or `eval`. The player's name appears only as text of the dialog title (the cell's accessible label) and of the «¿A quién sustituye?» options, drawn on screen; the `stage` string holds only the question kind and the cell's ids and column, and is never logged or stored. Nothing is stored outside the database: `pending` is in memory and `closeMatch`, `openMatch` and a failed load reset it (`EMPTY`).
- **Data layer:** no file of `src/data/` changed. The state layer reuses `saveCellChanges` and `listPlayers` through the new `commitMarkChange`, which reads first and writes in one transaction, keeps one undo entry per change and, when the read or the write throws, closes the question, sets `saveFailed` and publishes no grid. The layers hold: `src/ui/` imports only `@/state`, `@/i18n`, `@/domain/cell-menu` as a type and the dialog files; `src/state/` imports no `react-native`. `ask` and `drop` do not read or write the database.
- **Navigation:** no route was added or changed in meaning. `matches/[matchId]/index.tsx` only gains `onLongPressCell` (calls `openCellMenu`, which writes nothing) and `<MatchQuestions />`; the id is still parsed with `parseMatchId`. A deep link to a match (`planificadorperiodos://matches/1`, used in the two Maestro flows to check persistence after a restart) opens the match for reading and resets any question; nothing is deleted or written by arriving.
- **Destructive actions and the question flow (RF-045 to RF-055):** every mark change is the answer to a tap on a cell, a long press plus a menu choice, or a button of the dialog, never an effect or a route. A question is not a write (`ask` reads and saves nothing, pushes no undo entry, publishes no failure flag). While a question is open, `tapCell`, `openCellMenu`, `undo`, `addOvertime`, `removeLastOvertime`, `addToCallUp`, `removeFromCallUp` and `createPlayerInMatch` return `unchanged` (`hasPendingQuestion`, T100), so no write races the dialog. Removing an X is reversible with Undo, and the reminder asks before taking away an X in a period with a sub (constitution principle 2). A second press in the same instant is guarded by the `chosen` ref of `QuestionDialog`, as `ConfirmDialog` does with `confirmed`. The long press never also taps (`longPressed` ref reset on press-in), works only on marked cells (`enabled`) and a failed or cancelled gesture (the grid scrolls) opens nothing.
- **Texts:** the new dialog texts are in `src/i18n/es.json` (`grid.subOrStarter`, `grid.cellMenu`, `grid.chooseReplaced`, `grid.removeXReminder`); no loose text in JSX.
- **E2E flows** (`e2e/us5-subs.yaml`, `e2e/us5-undo-after-call-up.yaml`, step change in `e2e/us3-planning.yaml`): invented names, no token, URL or key; the only link is the app's own scheme.

### Could not be checked

- The long press against the grid's scroll and the cell's tap on a real device: Jest drives the gesture with the package's test utility and the Maestro runs of T066 exercise it on the simulators; the feel on a phone and a tablet is for T094 (device checklist), not a security matter.
- The behaviour of the Modal's `onRequestClose` on a real Android Back button: read from the code, covered by T094.
- Release-only items stay as in the earlier audits (SEC-T061-1, SEC-T061-2 and SEC-T061-5): the `INTERNET` block through `eas.json`, the dev-client residue in the release manifest and `Info.plist`, MobSF, `ITSAppUsesNonExemptEncryption`, the renewal of the osv exceptions before 2027-02-08.

### Verdict (Security, D3 part 1)

Clean. No blocking, important or minor finding; four informative notes. The first runtime use of `react-native-gesture-handler` brings no dependency, permission, network call, log of children's data or native setting change, every write stays behind an explicit tap or menu choice, and nothing acts while a question is open. The audit list of `docs/security.md` holds for this diff.

## Codex review run 3 (2026-11-25, whole D3)

Source: `specs/001-planificador-v1/codex-review.md`, run with `scripts/review.sh specs/001-planificador-v1 866d988 < /dev/null` on commit 82fef27 (branch `001-planificador-v1-d3` against `866d988`, review dated 2026-11-25 15:20). Scope: the whole D3 (T062 to T078).

Verdict: **not approved**. Counts: 2 BLOCKING, 0 IMPORTANT, 1 MINOR. Status: open, pending fixes in phase 6.

Findings, copied from Codex:

1. **BLOCKING · RF-052 · Long-pressing an empty cell marks it on release.** `src/ui/grid/grid-cell.tsx:44`. The long-press gesture is disabled for empty cells, so `longPressed` stays false and the Pressable's release calls `onTapCell`. RF-052 requires no change. The existing empty-cell test drives only the gesture and omits the Pressable's release; an in-memory regression reproduces the unexpected tap. Suggested fix: consume long presses on every cell, suppress the following tap, and open the menu only for marked cells. Test the full press-hold-release sequence.

2. **BLOCKING · RF-076 · Question dialogs do not support landscape on iPhone.** `src/ui/choice-dialog-question.tsx:56`. The dialog omits `supportedOrientations`; the installed React Native implementation defaults to portrait on iPhone. Changing mocked window dimensions in Jest does not exercise this native restriction. Suggested fix: explicitly support portrait and landscape in the dialog modes, add a configuration regression, and verify opening and rotating each dialog on iPhone.

3. **MINOR · Incorrect file attribution in the implementation explanation.** `specs/001-planificador-v1/summary.md:840`. Details editing, deletion and format changes are attributed to `match-list-repository.ts`, which implements only lists. Suggested fix: attribute those operations to `match-repository.ts`.

Category results (Codex):

| Category                                       | Result                                                                                                             |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| RF/E implementation, coverage and scope        | Findings 1 and 2. No unrelated feature additions found.                                                            |
| Constitution, layers, conventions and glossary | No findings.                                                                                                       |
| Test integrity                                 | Findings 1 and 2 expose coverage gaps. No deleted, skipped or weakened assertions found.                           |
| Security                                       | No findings: parameterised queries, no new network calls, no player-data logging, no new dependency or permission. |
| Explanations and reports                       | Finding 3.                                                                                                         |
| Simplicity and efficiency                      | No findings.                                                                                                       |

Validation (Codex): TypeScript, ESLint, traceability and focused/skipped-test checks passed; selected runs passed 605 domain/data/state tests and 48 focused checks. The additional RF-052 regression failed as described. Full verification, mutation testing and device checks were not rerun. No repository files were changed by Codex.

Open items for the orchestrator: none recorded by Codex beyond the three findings above. Findings 1 and 2 are BLOCKING and must be fixed (phase 6) before closing; finding 3 is a correction to `summary.md`.

### Fixes of 2026-11-25

- `39a2468` F-D3-06 RF-052: `src/ui/grid/grid-cell.tsx` keeps the long-press gesture enabled on every cell, so the release that ends a long press is never a tap; `onLongPressCell` is called only for a marked cell. New test: the full press-in, hold, press-out, press sequence on an empty cell calls neither callback (red before the fix: `onTapCell` was called).
- `fb1aee4` F-D3-07 RF-076: new `src/ui/modal-orientations.ts` (`ALL_ORIENTATIONS`) passed as `supportedOrientations` by the two `Modal`s of the app (`src/ui/choice-dialog.tsx`, `src/ui/choice-dialog-question.tsx`). New `src/ui/modal-orientations.test.ts` reads every non-test `.tsx` under `src/` and asserts each `<Modal>` passes it (red before the fix). Rotating each dialog on a real iPhone is still a device check.
- `56bbae6` MINOR: `summary.md` now attributes details editing, deletion and format change to `match-repository.ts`.
- Verify: `STRYKER_INCREMENTAL=1 npm run verify` passed types, lint, format and focused-tests; the full Jest run (4,444 tests) failed 1 to 5 tests per attempt (4 attempts), always different suites of `tests/app`, with «Exceeded timeout of 30000 ms» on a loaded machine; every one of those suites passes when run alone (for example 44 of 44 and 18 of 18). The same load flake is described above (2026-11-24). Traceability, Expo Doctor, npm audit, osv-scanner, gitleaks and semgrep were run by hand and are green; mutation testing is skipped (no domain change). A clean full `verify.sh` run is pending (CI).

- Clean verify (2026-11-25, machine idle, after the leftover Jest run of the earlier attempts ended): `STRYKER_INCREMENTAL=1 npm run verify` exit 0, 371 suites, 4,444 tests, traceability, Expo Doctor, osv-scanner, gitleaks and semgrep green. The earlier timeouts were load, not a defect.

## Codex review run 4 (2026-11-25, whole D3)

Source: `specs/001-planificador-v1/codex-review.md`, run with `scripts/review.sh specs/001-planificador-v1 866d988 < /dev/null` on commit 9c3675f (branch `001-planificador-v1-d3` against `866d988`, review dated 2026-11-25 20:00). Scope: the whole D3 (T062 to T078). Purpose: confirm the fixes F-D3-06 and F-D3-07 of run 3.

Verdict: **no blocking finding**. Counts: 0 BLOCKING, 1 IMPORTANT, 1 MINOR. Status: open, pending fixes in phase 6 (the important finding must be fixed unless the developer accepts recording it as pending).

Findings, copied from Codex:

1. **IMPORTANT · Present questions only from the focused grid.** `src/ui/grid/match-questions.tsx:109`. The stack `/ → /matches/1 → /matches → /matches/1` keeps two grids for the same match mounted. Both observe the shared `pending` question and make their Modal visible. Android presents these as separate native dialog windows. A component regression confirmed two visible Modals instead of one. Suggested fix: gate question presentation by route focus while retaining the session and Undo history; add a regression using the existing repeated-match stack fixture.

2. **MINOR · Update the deletion explanation to describe the final implementation.** `specs/001-planificador-v1/summary.md:859`. The main explanation still says match deletion uses `router.dismiss(2)`; the adjacent team-deletion explanation also describes superseded logic. Current code uses `leaveDeletedMatch` and `leaveDeletedTeam`. Suggested fix: rewrite these paragraphs around the helpers' current stack cleanup and fallback behavior.

Category results (Codex):

| Category                                       | Result                                                                                                             |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| RF/E implementation, coverage and scope        | Finding 1; all RF/E IDs have test references. No unrelated additions found.                                        |
| Constitution, layers, conventions and glossary | No findings.                                                                                                       |
| Test integrity                                 | No deleted, skipped or weakened assertions found. Finding 1 needs regression coverage.                             |
| Security                                       | No findings: parameterised queries, no new network calls, no player-data logging, no new dependency or permission. |
| Explanations and reports                       | Finding 2.                                                                                                         |
| Simplicity and efficiency                      | No findings.                                                                                                       |

Fixes of run 3: Codex raised no finding on F-D3-06 (RF-052, `39a2468`), F-D3-07 (RF-076, `fb1aee4`) or the MINOR of run 3 (`56bbae6`). This is absence of a finding, not an explicit confirmation.

Validation (Codex): TypeScript, ESLint, traceability and focused/skipped-test checks passed; 113 selected domain/data/state tests passed. Full verification and device tests were not rerun; GitHub was unreachable from the review. No repository files were changed by Codex.

Notes for the orchestrator: Codex states that the requested complete prerequisite reading was not completed (historical task and report content was inspected selectively). Codex's verdict on the important finding is not blocking; the orchestrator decides whether it is fixed or recorded as pending.

### Fixes of 2026-11-25 (run 4)

- **F-D3-08 IMPORTANT, fixed** in `0365a99` (RF-045): `MatchQuestions` only makes its dialog visible while its route is focused (`useIsFocused` of `expo-router`), so the stack `/ → /matches/1 → /matches → /matches/1` opens one dialog, from the focused grid. The session and the Undo history are untouched. Regression: `tests/app/match-screen.questions.stacks.test.tsx` (red before the fix with two Modals, green after; it also answers the question). The other Modal of the grid screen, the overtime confirmation of `useMatchActions`, is local state of the grid whose button was pressed, so it cannot open twice.
- **MINOR, fixed** in the commit of `summary.md` of this list: the paragraphs on deleting a match and a team now describe `leaveDeletedMatch` and `leaveDeletedTeam` (`src/ui/leave-deleted.ts`).
- **Verification:** `STRYKER_INCREMENTAL=1 npm run verify` green after `0365a99` ("All checks passed").

## Codex review run 5 (2026-11-25, whole D3)

Source: `specs/001-planificador-v1/codex-review.md`, run with `scripts/review.sh specs/001-planificador-v1 866d988 < /dev/null` on commit b242b06 (branch `001-planificador-v1-d3` against `866d988`, review dated 2026-11-25 21:59). Scope: the whole D3 (T062 to T078). Purpose: confirm the fix F-D3-08 of run 4.

Verdict: **no blocking finding and no important finding**. Counts: 0 BLOCKING, 0 IMPORTANT, 1 MINOR. Status: open. The minor finding is a suggestion; it does not prevent closing.

Findings, copied from Codex:

1. **MINOR · Remove the stale bullet about untested restored stacks.** `specs/001-planificador-v1/summary.md:926`. The bullet says restored grid/details stacks are untested and their destination unspecified. The diff adds stack-aware deletion handling, a `/matches` fallback and regression tests for those stacks, and the paragraph at `summary.md:932` documents the fix. Suggested fix: replace the stale bullet with the implemented behaviour and keep only the outstanding device verification.

Confirmation of F-D3-08 (run 4, finding 1, RF-045): Codex raised no finding on `0365a99`, so the fix is not reported as open. Codex did not explicitly confirm it either; this is absence of a finding.

Category results (Codex):

| Category                                       | Result                                                                                                             |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| RF/E implementation, coverage and scope        | No additional findings. The documented device acceptance checks remain pending.                                    |
| Constitution, layers, conventions and glossary | No findings.                                                                                                       |
| Test integrity                                 | No deleted, skipped or weakened tests found. Existing assertions preserved or strengthened.                        |
| Security                                       | No findings: parameterised queries, no new network calls, no player-data logging, no new dependency or permission. |
| Explanations and reports                       | Finding 1.                                                                                                         |
| Simplicity and efficiency                      | No findings.                                                                                                       |

Validation (Codex): TypeScript, ESLint, traceability and focused/skipped-test checks passed. A targeted Jest run produced 989 passing tests in 79 passing suites, and 59 suites failed with Reanimated mock-loading errors (`default.createAnimatedComponent`). Codex could not establish whether this comes from the versioned setup or the installed dependency environment, so it did not classify it as a branch defect. A green full verification was not reconfirmed by this review. No repository files were changed by Codex.

Open items for the orchestrator: the 59 failing suites in the Codex targeted run need a reproduction in a clean, writable installation before closing verification (question: is this the same Reanimated environment issue as the earlier load runs, or a new one?). Finding 1 is a MINOR correction to `summary.md`.

## Simulator and emulator pass of D3 (2026-11-26)

No physical device is available (Fernando, 2026-11-26): the checklist `device-checklist-d3.md` is covered with simulators and emulators, and what they cannot show is recorded as not checked. Builds: Release of `001-planificador-v1-d3` at `12a205d` (same content as `main` at `ecc712a`). Maestro 2.12.1.

| Flow                   | iPhone 17 (iOS 27.2) | iPad Pro 11 (iOS 27.2) | Android tablet emulator (API 37, 2560 x 1600) |
| ---------------------- | -------------------- | ---------------------- | --------------------------------------------- |
| us1-teams-and-players  | fail (row label)     | not run                | fail (keyboard); passes with `hideKeyboard`   |
| us2-match-and-call-up  | fail (row label)     | not run                | fail (keyboard)                               |
| us3-planning           | fail (row label)     | not run                | pass                                          |
| us3-interruption       | pass                 | pass                   | pass                                          |
| us4-warnings           | not run              | cut by the driver      | pass (357 steps): T060 flow part              |
| us5-subs               | fail (row label)     | fail (row label)       | pass                                          |
| us5-undo-after-call-up | fail (row label)     | not run                | pass                                          |
| us6-matches            | pass                 | fail (swipes)          | fail (keyboard)                               |
| us7-squad              | pass                 | pass                   | pass                                          |

- **The app showed no defect in any run.** Every failure is the flows, not the app:
  - **Row label (iOS):** since T074 the player rows are pressable and iOS reads «6, Fran» as one element, so `assertVisible: "Fran"` fails with the row on screen. Fixed by `F-E2E-01` (branch `fix/e2e-ios-merged-player-labels`, commit `90ed71b`, form approved 2026-11-26); the five flows then pass on the iPhone 17. The Android phone emulator and the iPad were not rerun with the new pattern.
  - **Keyboard (Android tablet):** the soft keyboard stays open and covers «Guardar»; `close-keyboard.yaml` only closes the iPad keyboard of iOS. `hideKeyboard` fixes `us1` but sends «Back» in `us6`, where the keyboard was already closed, and leaves the form. Not fixed: the flows are for a phone.
  - **Swipes (iPad):** `us6` swipes sideways for a phone and does not apply to the iPad grid. Not fixed.
  - **Driver cut:** `us4-warnings` on the iPad stopped in the keyboard subflow with no failed check; not repeated.
- **Two runs were void** because the disk was full (the database could not write: «No se ha podido guardar el cambio»); both were repeated with free disk.
- **Not checked with a simulator or emulator** (Maestro reads text only and no screenshot review was done): the light red cells and players in red by eye (T057), rotation and the dialogs in landscape on an iPhone (F-D3-07 is covered by Jest only), the iOS time wheels on the daylight-saving day, the 100 ms measurement of the 5th-generation iPad (T060, needs a camera at 240 fps on the real iPad), real touch (long press versus scroll) and the device language dialogs of Android. T060, T057 and T092 stay open for that reason.

## D3 close (2026-11-26)

Fernando decided on 2026-11-26 to close D3 **without physical device checks** (T057, T060, T092, T094 and the device part of T061 and T079), using the simulator and emulator pass above. What stays unchecked is listed in `summary.md` («D3 close») and in `device-checklist-d3.md`, which is kept for a pass on real devices before any store publication. Status of `spec.md`: Closed. Verification at the close: `STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify` exit 0 on the branch of PR 26 (373 suites, 4,460 tests).

## PR 30 (SMALL-3) Security and Codex review (2026-11-27)

Small change `fix/check-npm-audit-dates` (form: `small-change-form-check-npm-audit-dates.md`). Fernando approved fixing the findings on 2026-11-27 (chat). Codex output: `codex-review.md`.

**Security**

| Id          | Finding                                                                                                                                                                 | What was done                                                                                                                                                                                                                                                                                               |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| IMPORTANT-1 | The 90-day rule only applied inside `check-npm-audit`; `osv-scanner scan source` in `verify.sh` honours any `effectiveUntil` (even 2099) for other advisories.          | Fixed: `exceptionProblems` validates every `[[IgnoredVulns]]` entry (single full datetime with a zone, at most 90 days away; an expired one is inert and passes) and fails naming the id. It runs first in `main`; `verify.sh` already calls the script before `osv-scanner`, and a test checks that order. |
| IMPORTANT-2 | `toml.split("[[IgnoredVulns]]")` let an entry read the keys of the next table, so an entry with no `effectiveUntil` was approved by a following `[[PackageOverrides]]`. | Fixed: an entry ends at the next line that starts with `[`; test reproduces it (red before).                                                                                                                                                                                                                |
| MINOR-1     | A multi-line string (`"""`) in a block can spoof the expiry.                                                                                                            | Fixed, because it was a two-line change: an entry with `"""` or `'''`, or with more than one `id` or `effectiveUntil`, is refused. Tested.                                                                                                                                                                  |
| Note        | An entry written with 120 days becomes accepted when it is within 90 days, with no change to the file, because the check cannot see the approval date.                  | Accepted: the rule is counted from today, not from the approval. Recorded in `docs/security.md`: changes to exceptions are reviewed in a PR.                                                                                                                                                                |

**Codex**

| Severity  | Finding                                                                           | What was done                                                                                                                                                                                                                              |
| --------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| IMPORTANT | `2027-02-08t00:00:00z` and `2027-02-08 00:00:00Z` (valid RFC 3339) were rejected. | Fixed: lowercase `t`/`z` and a space are accepted, the value is read up to a trailing comment, the zone and the 90-day limit stay. Regression tests with these forms and with forms that still fail (no seconds, a string, trailing text). |
| IMPORTANT | Missing implementation and verification records.                                  | Fixed: «PR 30 (SMALL-3), review fixes» in `summary.md`, the form updated, and the verification below.                                                                                                                                      |

**Verification (2026-11-27):** `FORCE_MUTATION=1 npm run verify` exit 0 on the branch after the fixes (mutation testing forced although `src/domain/` did not change): 375 suites and 4,497 tests passed, coverage 99.12% of lines, `Traceability OK (2 specs checked)`, `Everything's fine` (drizzle), `20/20 checks passed` (Expo Doctor), final mutation score 96.61 (break threshold 80), `npm audit: no unapproved high or critical advisories.`, osv-scanner `No issues found`, gitleaks `no leaks found`, `All checks passed`. A first run failed only on Prettier for `codex-review.md` (fixed) and Expo Doctor because `node_modules` was installed for another branch (`npm ci` fixed it). The new tests were red before the code (15 failed) and green after.

## F-SMALL-1 review (2026-11-27)

Small change `small-change-form-remove-unused-expo-packages.md` (PR 32, branch `fix/remove-unused-expo-packages`), approved by Fernando on 2026-11-27 («Quita solo los tres»). It closes SEC-T061-3 for three of the four unused template packages.

**Security audit** (read-only, 2026-11-27): **no findings.**

- A grep finds no use of `expo-web-browser`, `expo-image`, `expo-device` or `ua-parser-js` in `src/`, `tests/`, `e2e/`, `scripts/`, `plugins/` or `app.json`.
- The lockfile loses only those three packages and `ua-parser-js` 0.7.41; `fbjs` keeps its own nested `ua-parser-js` 1.0.41.
- `app.json` loses only the `expo-web-browser` plugin; the permissions and `allowBackup` are unchanged.
- No new dependency. The exceptions of `osv-scanner.toml` (`glob`, `minimatch`, `qs`, `esbuild`) refer to none of the removed packages.
- Limit: the audit did not run `npm audit` or OSV-Scanner (no `node_modules` in the worktree); the CI does.

**Codex review** (`scripts/review.sh`, output in `codex-review.md`): **0 BLOCKING, 1 IMPORTANT, 0 MINOR.** Traceability, focused or skipped tests and lockfile consistency passed.

- IMPORTANT: the completion and verification records were missing from `review.md` and `summary.md`. Fixed by this record and by the entry in `summary.md`.

**Verification.**

- During the F-SMALL-1 work, before the rebase onto `main` (`75ddf26`), `npm run verify` on this change gave: typecheck, lint and format green, 373 suites and 4,460 tests passed. `expo-doctor` failed only because `main` still lagged the Expo SDK 58 patches (fixed by PR 28, merged).
- After the rebase, `expo-doctor` gave 18/18.
- A complete local `npm run verify` of the rebased tree was **not rerun**. The GitHub Actions CI of PR 32 is green and is the complete run.
- `npx prettier --check` was not run on this record (no `node_modules` in the worktree); the Markdown follows the style of the sections above.

## SMALL-4 review (2026-11-27)

Small change `small-change-form-security-question-dialog.md` (PR 31, branch `docs/security-question-dialog`, one line in `docs/security.md`), approved by Fernando on 2026-11-26.

**Security audit.** Not required: the change is documentation only and touches no dependency, data, navigation or configuration (AGENTS.md, rule 16).

**Codex review** (`scripts/review.sh`, output in `codex-review.md`), at `8a53a80`: 2 documentation files and 27 added lines reviewed. **0 BLOCKING, 0 IMPORTANT, 0 MINOR.** Codex notes that it read the historical sections selectively and did not run the full verification (the review environment has no dependencies); the PR's GitHub Actions run `scripts/verify.sh`.

**What was done.** Nothing to fix. This section is the missing phase 8 record (AGENTS.md, rules 13, 16 and 17). The complete verification is the CI of PR 31. `npx prettier --check` was not run on this record (no `node_modules` in the worktree); the Markdown follows the style of the sections above.

## Android time dialog 24-hour fix (2026-11-28)

Small change `small-change-form-android-time-picker-24h.md` (branch `fix/android-time-picker-24h`), approved by Fernando on 2026-11-28.

**Finding.** The Codex review of PR 28 (the Expo SDK 58 patch bump, merged on 2026-11-27) reported a BLOCKING finding: `PickerDialog` in `src/ui/date-time-field-android.tsx` did not set `is24Hour`. The `@expo/ui` 58.0.30 changelog confirms it: when `is24Hour` is not set, the community `DateTimePicker` follows the device's 12-hour or 24-hour setting, and `is24Hour` set to `true` keeps the 24-hour clock. So an Android device set to 12-hour time showed a 12-hour dialog, against RF-083.

**Fix.** The `DateTimePicker` of `PickerDialog` now has the prop `is24Hour` (true). `node_modules/@expo/ui/build/community/datetime-picker/types.d.ts` declares `is24Hour?: boolean` («Use 24-hour format», Android), so the prop has that exact name. The iOS field is a different file and is not touched.

**Tests.**

- Red: the new case «RF-083 E-032: the time dialog is told to use the 24-hour clock...» failed with `Expected: true, Received: undefined`, for the right reason (no `is24Hour`).
- Green: after the fix the same file passes; `PickerProps` of `tests/support/date-time-picker-double.ts` only gained the optional `is24Hour` field so the test can read it.

**Not checked on a real device.** Jest uses a double of the native module, which cannot tell a 12-hour dialog from a 24-hour one: it only proves the prop is passed. The behaviour on a real Android with the system clock at 12-hour has NOT been checked yet. Pending: on the emulator run `adb shell settings put system time_12_24 12`, open «Añadir hora» and look at the dialog before and after the change.

**Codex review of the fix** (`scripts/review.sh`, output in `codex-review.md`), at `7f8867e`: **0 BLOCKING, 1 IMPORTANT, 0 MINOR.** Codex found nothing on requirements and scope, architecture, test preservation, security, explanations or simplicity, and says the new assertion detects the prop being removed or set to false. The IMPORTANT finding is that the record had only the targeted Jest red and green and not the full `scripts/verify.sh` output (rule 13). Codex could not run Jest itself: its sandbox is read-only and rejected Jest's cache.

**Full verification.** `npm run verify` on the branch before the review passed end to end: typecheck, lint, format, tests with coverage, mutation score 94.92 (break threshold 80), Expo Doctor, `npm audit`, OSV-Scanner, secrets and static analysis, with no jest timeouts. The suite and test counts were not captured in that run. The authoritative full run is the GitHub Actions `verify` of PR 33, which must be green before the merge; its result is the one to cite.

**Security audit.** Not required: one prop on one UI component, with no change in dependencies, data, navigation or configuration.

**Still pending (phase 9, device).** The native check on an Android emulator with the system clock at 12-hour, described above, remains open and is not a finding.

## PR 28 (F-SMALL-5) Security and Codex review (2026-11-28)

Small change `small-change-form-expo-sdk-58-patches.md` (PR 28, branch `fix/expo-sdk-58-patches`, merge commit `75ddf26`), approved by Fernando on 2026-11-27. It was merged without the phase 8 records; this section is the retroactive record (AGENTS.md, rules 13, 16 and 17). Fernando approved recording it on 2026-11-28 (chat). Codex output: `codex-review.md`, section «PR 28 (F-SMALL-5), retroactive run».

**Security audit** (read-only, 2026-11-28): **no BLOCKING, no IMPORTANT, 3 MINOR.**

- The diff touches only `package.json`, `package-lock.json` and the form. No package was added or removed, all resolved URLs are on `registry.npmjs.org`, no package gained an install script (still 5), and no integrity value or licence changed.
- `npm audit` is identical before and after (36 moderate, 0 high, 0 critical) and osv-scanner 2.7.1 gives «No issues found» with the same 9 vulnerabilities filtered. `node-forge` moved 1.4.3 to 1.4.4.

| Id  | Severity | Finding                                                                                                                                                                                                                                                                       | What was done                                                                                                                                        |
| --- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| M-1 | Minor    | The form called every bump a «patch release», but some are minor releases: `expo` 58.0.26 to 58.1.0 and, transitive, `expo-dev-launcher` 58.0.21 to 58.1.0, `expo-modules-core` 58.1.0 to 58.2.0, `@expo/fingerprint` 0.21.10 to 0.22.0 and `@expo/ws-tunnel` 2.0.1 to 2.1.1. | Fixed here: the form now says «updates within SDK 58; some are minor releases» and lists those jumps.                                                |
| M-2 | Minor    | `expo-dev-launcher` moved to 58.1.0.                                                                                                                                                                                                                                          | Pending, not now: for the first release, repeat the dev-client residue check of `docs/security.md` («Before each release») against the 58.1.0 build. |
| M-3 | Minor    | `masked-view` became an optional peer of `expo-router` and nothing in the repository imports it.                                                                                                                                                                              | Nothing to do: covered by the green verification.                                                                                                    |

Limits of the audit: package contents were not inspected (registry metadata only), the auditor did not run `verify.sh`, and nothing was run on a device.

**Codex review** (2026-11-28, `scripts/review.sh specs/001-planificador-v1 1c2b38a`, HEAD `75ddf26`): **1 BLOCKING, 1 IMPORTANT, 1 MINOR.** Codex could not run Jest (no `node_modules` in its worktree).

| Severity  | Finding                                                                                                                                         | What was done                                                                                                                                                                              |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| BLOCKING  | The Android time dialog no longer guaranteed the 24-hour format: `@expo/ui` 58.0.30 follows the device clock when `is24Hour` is unset (RF-083). | Confirmed and fixed by PR 33 (merge `4d19b51`, section «Android time dialog 24-hour fix (2026-11-28)», `SMALL-6`). The check on an Android emulator with a 12-hour clock is still pending. |
| IMPORTANT | Completion evidence missing in `review.md`, `summary.md` and `plan.md`.                                                                         | Fixed by this record. Dependency justification: it is not a new dependency, versions only moved, as the form says, so no row in `plan.md` is needed.                                       |
| MINOR     | The «patch releases» wording.                                                                                                                   | Fixed (M-1 above).                                                                                                                                                                         |

**Verification of PR 28.** `npm run verify` was green end to end on 2026-11-27 (373 suites and 4,460 tests; 375 after later PRs), `expo-doctor` 18/18, and the GitHub Actions CI of PR 28 was green.

## PR 29 (SMALL-2) Security and Codex review (2026-11-28)

Small change `small-change-form-not-found-route.md` (PR 29, branch `fix/not-found-route`, merge commit `85e0357`): a Spanish `+not-found` route. It was merged without the phase 8 records; this section is the retroactive record (AGENTS.md, rules 13, 16 and 17), approved by Fernando on 2026-11-28 (chat). Codex output: `codex-review.md`, section «PR 29 (SMALL-2), retroactive run».

**Security audit** (read-only, 2026-11-28): **no findings.**

- The screen imports only `useRouter`, `useTranslation` and React Native primitives. It uses no `usePathname`, params or segments, so no URL data is reflected. It has no effects and no store access.
- The button calls `router.replace("/")` with a fixed literal. No network, no logging.
- Texts come from `es.json` (`notFound.title`, `notFound.screenMessage`, `notFound.back`). No new dependency or permission; the link scheme is unchanged.
- Limit: not run on a device or simulator; the not-found screen is covered by Jest only.

**Codex review** (2026-11-28, `scripts/review.sh specs/001-planificador-v1 75ddf26`, HEAD `85e0357`): **0 BLOCKING, 1 IMPORTANT, 1 MINOR.** Codex could not run Jest, TypeScript or ESLint (no dependencies in its worktree).

| Severity  | Finding                                                                                                                                                                                                                                                                                            | What was done                                                                                                                                                                                                                                                                                                           |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| IMPORTANT | Missing completion and verification records in `summary.md` and `review.md`, and SEC-T061-4 without an updated status.                                                                                                                                                                             | Fixed by this record (SEC-T061-4 below).                                                                                                                                                                                                                                                                                |
| MINOR     | The comment in `src/app/+not-found.tsx:6` says nothing remains to go back to, but `router.replace("/")` replaces only the current screen, so earlier stack entries can remain; the test at `tests/app/not-found.test.tsx:72` checks only the cold start (an unknown address as the initial route). | **OPEN, not fixed here (closed by SMALL-7, section «Not-found wording fix (2026-11-28)» below):** it is a change in `src/` and `tests/` and needs its own small change form. Proposed fix: reword the comment, qualify the test title as a cold start, and add a running-app case only if an empty history is intended. |

**Verification of PR 29.** Its local `npm run verify` was green (2026-11-26/27) and the GitHub Actions CI of PR 29 was green.

**SEC-T061-4 (deep link to a path with no route).** Status updated on 2026-11-28: the Spanish `+not-found` screen now exists and is covered by Jest. The check on a device or simulator (open `planificadorperiodos://foo` once) is **still not done**: the item stays open.

## Not-found wording fix (2026-11-28)

Small change `small-change-form-not-found-history-wording.md` (SMALL-7, branch `fix/not-found-history-wording`), approved by Fernando on 2026-11-28 (chat). It closes the MINOR finding of the Codex review of PR 29: the comment in `src/app/+not-found.tsx` said nothing remains to go back to, but `router.replace("/")` replaces only the current screen.

**The fix.** Only the comment of `src/app/+not-found.tsx` changed: `replace` swaps the unknown address for the list of teams, so the unknown address is not kept in the history, and earlier entries of the stack may remain. No code line changed. In `tests/app/not-found.test.tsx` the RF-073 case is now titled as the cold-start case, and a new RF-073 case covers the running app.

**What the new case proves.** It renders the list of teams, opens the unknown address over it, presses «Volver a los equipos», and checks that the list of teams shows, the pathname is `/` and the unknown screen is gone; then it goes back until it cannot and checks that the unknown screen never shows again. It does not claim an empty history.

**Mutation by hand.** With `router.replace("/")` changed to `router.push("/")` in `src/app/+not-found.tsx`, 2 of the 4 cases failed: the new running-app case (the unknown screen was still the current screen) and the cold-start case (`canGoBack()` was true). The change was reverted exactly (`git checkout`), and both pass again. So the new case is not too weak: it tells `replace` from `push`. It was a characterisation test, green before the mutation by design (the code already did this).

**Limits.** `testRouter.push` of `expo-router/testing-library` cannot open the unknown address (it asserts the pathname it lands on, and the unknown address reports `/`), so the case opens it with the real `router.push` of `expo-router` inside `act`. The case checks the unknown screen never shows when going back; it does not check what exactly remains in the stack. Not run on a device or simulator. Codex review of this branch has not run yet.

**Codex review of the fix** (`scripts/review.sh`, output in `codex-review.md`), at `104cb26`: **0 BLOCKING, 1 IMPORTANT, 1 MINOR.** The IMPORTANT finding is that this section had the targeted tests and the by-hand mutation but not the full `scripts/verify.sh` result (rule 13); Codex could not run Jest in its read-only sandbox. The MINOR finding is that the "To learn" text of `summary.md` said an existing screen below is needed to tell `replace` from `push`, while the cold-start case already tells them apart through `canGoBack()`, as the mutation report shows.

**What was done.** MINOR: fixed, the "To learn" text now says both cases can detect `push` and the running-app case adds coverage for an app that already has a screen below. IMPORTANT: `npm run verify` on this branch before the review passed end to end (375 suites, 4,499 tests, Expo Doctor 20/20, mutation score 94.92, dependencies, secrets and static analysis); the full run that counts is the GitHub Actions `verify` of PR 35, which must be green before the merge. Security audit: not required (a comment and a test; no change in dependencies, data, navigation behaviour or configuration).

## iOS Release checks on the simulator (2026-11-29)

Done by the assistant on `main` at `6807fe4`, with a Release build (`npx expo run:ios --configuration Release`, with `LANG=en_US.UTF-8` because CocoaPods failed on the default locale) installed on the iPhone 17 simulator, iOS 27.2. No code or configuration changed. The build was made from the shared checkout of this session; the final step of `expo run:ios` (opening the dev-client URL) failed with `--no-bundler`, which is expected and does not affect the installed app.

**SEC-T061-4 (deep link to a path with no route): CLOSED on the simulator.** With the app running, `xcrun simctl openurl <iPhone 17> planificadorperiodos://foo` showed the Spanish screen: header «Pantalla no encontrada» with a back button «Equipos», the text «Esta dirección no existe en la app.» and the button «Volver a los equipos». Pressing the button showed the list of teams (header «Equipos», «Alevín A», «Nuevo equipo», «Todos los partidos»). Not checked: a cold start from the link (app closed), a physical device, the iPad and Android. Observation, not a finding: after the button the header still shows a back button «Equipos», which means a screen of the list was already below in the stack (the app had been launched and the link opened over it); `replace` removed only the unknown screen, as the SMALL-7 wording says.

**Dev-client residue in the production build (`docs/security.md`, "Before each release"): OPEN FINDING, F-SMALL-8.** `Info.plist` of the Release `.app` was read with `PlistBuddy`:

| Item                               | Result                                                    |
| ---------------------------------- | --------------------------------------------------------- |
| `exp+planificador-periodos` scheme | **Present** in `CFBundleURLTypes` (the dev-client scheme) |
| `NSLocalNetworkUsageDescription`   | Absent                                                    |
| `NSBonjourServices`                | Absent                                                    |
| `NSAllowsLocalNetworking`          | `true` (`NSAllowsArbitraryLoads` is `false`)              |
| Dev launcher or dev menu files     | None found in the `.app` or in `Frameworks/`              |

So the local-network and Bonjour keys are gone, but the `exp+` scheme is still in the build, and `NSAllowsLocalNetworking` is `true`; the release checklist asks for the residue to be gone. `expo-dev-client` is in `dependencies`, not in `devDependencies`. Not established: whether an EAS `production` build (not set up yet) removes the scheme, and whether `NSAllowsLocalNetworking` comes from `expo-dev-client` or from the React Native template. Both must be checked on the first EAS production build and, if they stay, a decision is needed (for example a config that drops `expo-dev-client` from the production profile). Nothing was changed.

**Not done in this pass:** the Android 24-hour time dialog check (pending, last), and everything on a physical device.

## Android 24-hour time dialog on the emulator (2026-11-29)

Done by the assistant on `main` at `8804222`, with a Release build (`npx expo run:android --variant release`) on the emulator `Medium_Phone_API_37.0` (API 37). No code or configuration changed. It closes the check left open by PR 33 (F-SMALL-5, the Android time dialog must be 24-hour whatever the device clock).

**Result: PASSED.** With the system clock forced to 12-hour (`adb shell settings put system time_12_24 12`, read back as `12`), the match form «Nuevo partido» → «Añadir hora» opened the time dialog at 12:00 showing the 24-hour dial (outer ring 0 to 11, inner ring 12 to 23) and no AM/PM selector; the accessibility tree has hours «0 hours» to «23 hours» and no AM or PM node. The setting was put back to 24-hour afterwards.

**Not done:** the same check with the code before PR 33 (to see the 12-hour dialog fail), pressing «Aceptar» and the saved time, a physical Android device, and the Android tablet.

## Codex review of SMALL-10 (2026-11-29)

Command: `scripts/review.sh specs/001-planificador-v1 main`, at commit `66a4f2c`. Full output in `codex-review.md`. Verdict: request changes. **0 MINOR, 1 IMPORTANT, 1 BLOCKING.** Codex could not run Jest in its read-only sandbox, so the test result is not confirmed by the review.

1. **BLOCKING — Returning to a duplicate match screen clears Undo.** `src/app/matches/[matchId]/index.tsx:67`. Opening `/matches/1` twice creates two grids sharing one session. After marking the upper grid and pressing Back, its cleanup calls `closeMatch()` because ownership is checked only by match ID. Undo history disappears although the coach remains inside the same match, violating RF-057. An executable probe against the installed router confirmed identical pushes create separate routes. Fix proposed by Codex: prevent duplicate same-match grids, or track route-instance ownership so returning to an existing grid preserves its session; add a regression covering duplicate open → mark → Back → Undo.

2. **IMPORTANT — SMALL-10 lacks recorded completion and verification evidence.** `docs/security.md:46`. This line states that the local prebuild was checked, but `review.md` contains no SMALL-10 verification or generated-file results, and `summary.md` does not describe the implemented change. Fix proposed by Codex: record the full verification result and actual iOS/Android prebuild observations in `review.md`; add the implementation explanation and remaining release checks to `summary.md`.

Codex checks by category: RF/E implementation, tests and scope — finding 1; constitution, layers, conventions and glossary — none; deleted, skipped or weakened tests — none (placeholder-test deletion was explicitly approved); security — none from static inspection; explanation and report accuracy — finding 2; simplicity, clarity and efficiency — none.

Codex ran TypeScript, lint, traceability, focused/skipped-test checks and Gitleaks, all passing. Jest could not execute (read-only sandbox blocked cache writes). npm audit and OSV failed on DNS resolution; Semgrep failed during certificate initialization.

**Pending:** the findings above are not fixed here. Phase 8 gate is not met while the BLOCKING finding is open.

**Note on the Codex run above (2026-11-29).** It used `main` as the base, and the local `main` of this checkout is behind `origin/main`, so Codex reviewed the whole difference of already merged work, not only SMALL-10. The BLOCKING finding is about `src/app/matches/[matchId]/index.tsx`, which SMALL-10 does not touch, so it is **not a finding of this change**; it is recorded below as a possible pre-existing problem. The IMPORTANT finding (missing evidence) is answered in the next sections. The review is run again against `origin/main` once the records are committed; that result is appended after these sections.

## Implementation and verification of SMALL-10 (2026-11-29)

Form `small-change-form-production-dev-client-residue.md`, approved by Fernando on 2026-11-29 (chat). Commits `66a4f2c` (change) and `6a86d4b` (Security follow-ups).

**Tests first.** `npx jest tests/plugins/production-dev-client-residue tests/plugins/blocked-permissions-config` before the change: 7 failed, 35 passed, all 7 failures production cases (ATS override `Received: undefined`, dev-client plugin entry missing). Follow-up of SEC-S10-5: the props test failed before the code (`launchMode` was dropped), and the `addGeneratedScheme: true` test already passed (a regression guard, said plainly). The existing test `blocked-permissions-config.test.ts` was touched: its `withoutBlocked` helper now also ignores the dev-client plugin entry and `ios.infoPlist`, because the old production case ("nothing but `blockedPermissions` differs from app.json") cannot hold once the production variant adds them on purpose; no assertion was removed or weakened and the new file tests those differences strictly.

**Real prebuild check** (`LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 npx expo prebuild --clean --no-install`; the native folders were deleted after each run; no native build, no Release run, no device):

| Platform and variant              | Result                                                                                                                                                                                                                            |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| iOS, `APP_VARIANT=production`     | `CFBundleURLTypes`: one dict with `planificadorperiodos` and `com.fernando.planificadorperiodos`; `NSAppTransportSecurity = { NSAllowsArbitraryLoads = false }`; 0 matches of `exp+planificador` and of `NSAllowsLocalNetworking` |
| iOS, no variable (control)        | a second `CFBundleURLTypes` dict with `exp+planificador-periodos`; `NSAllowsLocalNetworking = true`; 1 match each                                                                                                                 |
| Android, `APP_VARIANT=production` | 0 matches of `exp+planificador` in `AndroidManifest.xml`; only the `https` and `planificadorperiodos` schemes; INTERNET `tools:node="remove"`                                                                                     |
| Android, no variable (control)    | 1 match of `exp+planificador`                                                                                                                                                                                                     |

Both stop conditions of the form were checked: the override replaces the template key (it does not merge it), and `addGeneratedScheme: false` drops the scheme on both platforms.

**`npm run verify`** at `66a4f2c`: exit 0, "All checks passed", 376 suites, 4514 tests; mutation skipped (no `src/domain/` change). At `6a86d4b`: "All checks passed", exit 0, and a separate `npx jest`: 376 suites, 4516 tests. The per-stage lines and the coverage percentages were not captured. The GitHub Actions CI of the PR is the full run.

## Security audit of SMALL-10 (2026-11-29)

Read-only audit of commit `66a4f2c` by the Security role. **Blocking: none.** With `APP_VARIANT` exactly `production` the config removes the `exp+` scheme and `NSAllowsLocalNetworking` and weakens nothing else (the ATS stays `NSAllowsArbitraryLoads = false`; INTERNET and the other blocked permissions, `scheme`, `allowBackup: false` and the other plugins are kept). No dependency, lock file or secret changed; `npm audit` and `osv-scanner` were not run by the auditor (the PR's CI runs them).

| ID        | Severity      | Finding                                                                                                                                                                                                                                | Status                                                                                                                                                                                                                                                                                          |
| --------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SEC-S10-1 | Important     | The fix is opt-in (fail-open): without `APP_VARIANT=production` (and there is no `eas.json` yet) the scheme, `NSAllowsLocalNetworking` and INTERNET stay. One forgotten variable now controls three items (SEC-D2-7 was one).          | **Open, release gate:** create `eas.json`, every store profile sets the variable, read the built artifacts. F-SMALL-8 is "fixed in config, unverified on a built artifact". Fail-closed was not chosen: it would break `npm run ios` and `npm run android` unless the scripts set the variable. |
| SEC-S10-2 | Informational | In a Release build the dev launcher and dev menu are not linked on iOS (`debugOnly`) and are empty stubs on Android (`disableInRelease`); only small stub classes remain, nothing exported. `configureInRelease` would re-enable them. | Checklist item added: `gradle.properties` must not set `expo.devlauncher.configureInRelease` or `expo.devmenu.configureInRelease`.                                                                                                                                                              |
| SEC-S10-3 | Minor         | `NSBonjourServices` and `NSLocalNetworkUsageDescription` stay in the prebuilt source `Info.plist` even for production and are removed by a Release build phase, so the check must read the built `.app`/IPA, not the prebuild.         | Fixed in `docs/security.md` (`6a86d4b`).                                                                                                                                                                                                                                                        |
| SEC-S10-4 | Minor         | The checklist line was one long line and the prebuild check was not traceable.                                                                                                                                                         | Fixed: sub-bullets in `docs/security.md`; the prebuild observations are recorded above.                                                                                                                                                                                                         |
| SEC-S10-5 | Minor         | The config discarded the props of an existing `expo-dev-client` entry; the guarantee also depends on two internal Expo behaviours (user plugins run before the legacy auto-plugins; run-once lets the first caller win).               | Props merge fixed with tests (`6a86d4b`). The ordering risk is covered only by the artifact check, to re-run after every Expo upgrade.                                                                                                                                                          |
| SEC-S10-6 | Minor         | A developer who prebuilds with the variable and then uses the dev client without `--clean` keeps a native project without the scheme.                                                                                                  | Fixed: comment in `app.config.js` (`6a86d4b`).                                                                                                                                                                                                                                                  |
| SEC-S10-7 | Informational | Android: the only source of the scheme is `withGeneratedAndroidScheme`; the remaining deep-link surface is the app's own `planificadorperiodos` scheme (SEC-T061-4). Could not confirm `usesCleartextTraffic` from the template.       | None.                                                                                                                                                                                                                                                                                           |

## Possible pre-existing finding, not part of SMALL-10 (2026-11-29)

The Codex run against the stale base reported: opening `/matches/1` twice creates two grids that share one session; marking on the upper grid and pressing Back runs the cleanup of the first one, which calls `closeMatch()` because ownership is checked only by match ID, so the Undo history disappears while the coach is still in the same match (RF-057). Codex says an executable probe against the installed router confirmed that identical pushes create separate routes. It is **not verified here**: nobody reproduced it in the app, and whether a coach can reach two screens of the same match (the app has no link that does it, but a deep link or a double tap might) is not established. It needs its own investigation and, if real, its own change (it touches the match screen, so at least small, probably medium).

## Codex review of SMALL-10, second run against origin/main (2026-11-29)

Command: `scripts/review.sh specs/001-planificador-v1 origin/main`, at commit `31471b4`. The first run failed with a Codex usage limit, so there was no output then; this run completed. The reviewed diff is `git diff origin/main...HEAD`, which contains the four SMALL-10 files (`app.config.js`, `docs/security.md`, `tests/plugins/production-dev-client-residue.test.ts`, `tests/plugins/blocked-permissions-config.test.ts`) and the records under `specs/001-planificador-v1/` (the small-change form, `summary.md`, `review.md` and `codex-review.md`).

**Findings by severity:** BLOCKING 0, IMPORTANT 0, MINOR 0. Codex wrote: "No new BLOCKING, IMPORTANT or MINOR findings."

**Categories checked by Codex:** RF/E implementation, tests and scope (no branch-introduced gaps, traceability passes); constitution, layers, conventions and glossary (no findings); test integrity (no findings; existing coverage preserved by strict tests for the intentional configuration changes); security (no new network calls, logging, queries, dependencies or permissions); explanations and reports (accurately distinguish configuration checks from pending Release artifact checks); simplicity, clarity and efficiency (no findings).

**Checks reported by Codex as passing:** TypeScript, ESLint, focused/skipped-test checks and formatting, excluding the active review output. Fourteen direct configuration assertions passed. Expo introspection confirmed the expected production and development schemes, ATS configuration and Android INTERNET handling.

**Verification limits reported by Codex:**

- Jest could not run because the read-only sandbox blocked its cache write.
- Full verification stopped on formatting of the already-modified `codex-review.md`.
- GitHub CI was unreachable from the review run.
- Built Release artifacts remain unverified; the documented production-profile and artifact checks still apply (open item SEC-S10-1 above).

**Verdict:** no blocking finding is open from this review. The earlier SEC-S10-1 release gate remains open as recorded in the Security audit above.

## Investigation of F-SMALL-9: two grids of the same match (2026-11-30)

It follows "Possible pre-existing finding, not part of SMALL-10". **The finding is real.** Done by the assistant at `ad6755c`; no code changed. The proposed fix is in `small-change-form-duplicate-match-grid.md`, waiting for approval.

**Jest probes** (temporary file, deleted afterwards; real `src/app` routes with `renderRouter`, real session store on the in-memory database, expo-router 58.0.33):

| Way in                                                          | Grids in the stack                | Result                                                                                                                                               |
| --------------------------------------------------------------- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `router.push` of the open match, mark, Back                     | 2                                 | Same match shown; `closeMatch` once and `openMatch` again; history empty and «Deshacer» disabled; the mark stays saved                               |
| Two presses on a row of «Todos los partidos», also in one `act` | 2                                 | Same as above once a mark is made                                                                                                                    |
| Link to the open match, received on its grid                    | 1                                 | No duplicate                                                                                                                                         |
| Link to the open match, received on its call-up or its details  | 2 (the new one above that screen) | After Back, the session is closed with the call-up or details in front; going back again reopens it with an empty history                            |
| `router.navigate` twice, in sequence or in one `act`            | 1                                 | No duplicate                                                                                                                                         |
| `dangerouslySingular` on the grid route (tried, then reverted)  | 1                                 | Fixes the double press; with the link on call-up or details the grid is moved above them and the session still ends closed with that screen in front |

The links were simulated by calling the listener that Expo Router registers through `expo-linking`.

**In the app**, on the iPhone 17 simulator (iOS 27.2) with the Release build already installed (built 2026-11-29 10:20; the grid screen has not changed since 2026-11-24). No native build.

- Two taps in quick succession on the match row of «Todos los partidos» (sent by the simulator tool, not by a finger), a mark, Back: the grid of the same match stayed, with the mark and «Deshacer» disabled.
- With the call-up open, `planificadorperiodos://matches/1` opened a second grid without any system question. Back showed the call-up screen with «No se ha encontrado: puede que se haya borrado.»
- The test mark was removed afterwards.

**Not checked:** Android, a physical device, the double tap on the team screen's row in the app, and how fast a finger must be. The app has no link, notification or shortcut that opens a match from outside.

## Implementation and verification of SMALL-11 (2026-11-30)

Form `small-change-form-duplicate-match-grid.md`, approved by Fernando on 2026-11-30 (chat). Code and tests in commit `34570eb`.

- **Red tests first** (Test designer): 9 tests in `tests/app/duplicate-grid.rows.test.tsx` and `duplicate-grid.session.test.tsx`. Before the code, 6 failed on the intended assertion (two grids after the double press; `closeMatch` called; the not-found message under the call-up and the details) and 3 characterisation cases passed (leaving the last grid closes the session).
- **Code** (Implementer): the change described in the form's "How". No existing test was changed.
- **`npm run verify`** (Implementer, on the code of that commit): exit 0, "All checks passed". 378 suites and 4525 tests passed; coverage 98.85 % statements, 95.67 % branches, 98.89 % functions, 99.12 % lines; types, lint, format, no focused or skipped tests, traceability, database, Expo Doctor (20/20), npm audit, OSV-Scanner, gitleaks and Semgrep passed. Mutation testing skipped: `src/domain/` did not change.
- **Not done:** the fix has not been run on a simulator or a device (it needs a new native build and disk is short). Android not checked.

## Codex review of SMALL-11 (2026-11-30)

- Command: `scripts/review.sh specs/001-planificador-v1 origin/main`
- Branch: fix/duplicate-match-grid, commit 0159e83, diff `origin/main...HEAD`
- Output: `specs/001-planificador-v1/codex-review.md` (Codex, 2026-11-30 10:48)

Codex findings:

- Blocking: none.
- Important: none.
- Minor: none.

Codex result by category:

| Category                             | Result                                                                                        |
| ------------------------------------ | --------------------------------------------------------------------------------------------- |
| RF/E coverage and scope              | No findings; traceability passes.                                                             |
| Constitution, layers and conventions | No findings.                                                                                  |
| Test integrity                       | No existing tests deleted or modified; new tests assert navigation, Undo and persisted marks. |
| Security                             | No findings; no added network calls, logs, SQL, dependencies or permissions.                  |
| Explanations and reports             | No findings; SMALL-11 descriptions match the diff.                                            |
| Simplicity and efficiency            | No findings; ownership counting is small and appropriately scoped.                            |

Checks reported by Codex: typecheck, lint, formatting, traceability, focused/skipped-test checks and isolated ownership-registry checks passed.

Codex note: Jest stopped before executing tests because the read-only sandbox denied a temporary cache write (`EPERM`). The full verification result reported by the Implementer was therefore not independently reproduced by Codex. Simulator/device verification of the fix remains pending.

## Security audit of SMALL-11 (2026-11-30)

Security role, `git diff origin/main...HEAD` at `135c396`. Audited because the change touches navigation. Reference: OWASP MASVS (mainly MASVS-PLATFORM, deep links) and `docs/security.md`.

**Verdict:** no blocking or important finding, and SMALL-11 introduces no finding. One minor finding that already existed (SEC-S11-1).

**"Audit of each change":**

| Item                                        | Result                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dependencies, permissions, configuration    | No change to the package files, `app.json` (`allowBackup: false`, blocked permissions, backup plugin listed once, same scheme), `app.config.js`, `plugins/`, `scripts/`, `.github/` or `osv-scanner.toml`. The prebuild and native items were not re-run: none of their inputs changed.                                                                                                             |
| Data, logs, network                         | No change in `src/data/` or `src/domain/`. No new query, write, storage, log, network call, rule-disabling comment or state middleware. `match-screen-owners.ts` keeps only match IDs and counts, in memory.                                                                                                                                                                                        |
| Route parameters                            | The grid still reads `matchId` through `parseMatchId`, and a screen is counted only when the ID is not null. The two list rows build the route from the numeric ID of a stored match.                                                                                                                                                                                                               |
| Writes and deletions on open                | None. `openMatch` only reads and `closeMatch` only clears memory. A link to a grid still writes and deletes nothing.                                                                                                                                                                                                                                                                                |
| Leaving a deleted match or team             | `leave-deleted.ts` is unchanged and still removes the routes of what was deleted. When the delete removes two grids of the match, each releases its count and the last one closes the session.                                                                                                                                                                                                      |
| Questions                                   | With the same match, the second grid does not reopen the session (as before), and only the focused grid shows a pending question. Opening another match still clears it. A question writes nothing.                                                                                                                                                                                                 |
| `router.navigate`                           | In the installed expo-router 58.0.33, with a route of the same name in front it reuses that screen and changes its parameters. So a second press that arrives with the grid in front reuses it, also if it is on another row. By reading the code, when the parameters of a grid change, the cleanup releases the old ID before the new one is opened and counted, so the count follows the screen. |
| `npm audit`, OSV-Scanner, gitleaks, Semgrep | Run again in this audit: all passed. `npm audit` shows no unapproved high or critical advisory; OSV-Scanner reports no issues after the approved exceptions in `osv-scanner.toml` (unchanged); gitleaks found no leaks; Semgrep exited 0.                                                                                                                                                           |

**The deep link of "Investigation of F-SMALL-9".** For a second grid of the **same** match over its call-up or details, the change removes the effect: the session stays open and the screen below keeps showing the match. The link still opens a screen only; it triggers no write or deletion. `npx jest tests/app/duplicate-grid`: 2 suites and 9 tests passed. These tests stack the grid with `router.push`; they do not send a real link.

**Findings:**

- Blocking: none.
- Important: none.
- Minor:
  - **SEC-S11-1 (already on `main`, not introduced or fixed by SMALL-11):** a `planificadorperiodos://matches/<other id>` link, with another match or an ID that does not exist, received over the call-up or the details of match A, opens a grid that takes over the shared session. After Back, that screen shows the not-found message, and going back to A's grid reopens it with an empty Undo history (against what RF-057 says). Saved marks and other stored data do not change, so the link has no destructive action on stored data; only the in-memory history is lost. The app publishes no such link. Found by reading `useOwnSession` and `match-session-store.ts`; not run in a test or in the app. Not blocking for SMALL-11, whose form covers only a second grid of the same match; whether to change it is the developer's decision.

**Not checked:** a real link in a test or in the app after the change, a simulator or device run of the fix, Android, and built Release artifacts (no native build: disk is short). The open release gate of SEC-S10-1 is not affected.

## Investigation of SEC-S11-1: a link to another match (2026-11-30)

**The finding is real, and wider than recorded in the audit.** Done by the assistant on the code of SMALL-11 (`c17844e`); no code changed. The proposed fix is in `small-change-form-links-while-running.md`, waiting for approval.

**Jest probe** (temporary file, deleted; real routes and session store; the links call the listener that Expo Router registers through `expo-linking`). With a mark made in match 1, a link to match 2 (real) and to match 999 (missing), received on the grid, the call-up, the new-player screen and the details of match 1: eight cases.

- All eight stack a second grid. Back on the grid of match 1, «Deshacer» is disabled, also when the link arrived on the grid itself. The mark stays saved.
- Link to a **real** match over the call-up, the new-player screen or the details: after Back, each of those screens of match 1 says «No se ha encontrado: puede que se haya borrado.» until the coach is back on the grid.
- Link to a **missing** match over the same screens: the same message, for the same screens.

**Cause.** The app has one match session. The new grid takes it over (or leaves it as not found), the screens above the first grid only read it, and the Undo history is not kept for the match that was taken over.

**In the app**, on the iPhone 17 simulator (iOS 27.2), with the installed Release build of 2026-11-29, which does not have SMALL-11 (it does not change this path): mark, «Convocatoria», `planificadorperiodos://matches/999`, Back: the call-up showed the not-found message; Back again: the grid kept the mark with «Deshacer» disabled. The link to another real match was not tried in the app (the simulator has one match). The test mark was removed.

**How a coach could get there.** Only by opening a `planificadorperiodos://` address from outside the app (typed, or a link from another app or a web page). The app publishes none and has no notifications or shortcuts, so it is very unlikely.

**Probe of the proposed fix** (temporary `src/app/+native-intent.ts`, deleted): with `redirectSystemPath` returning `null` when `initial` is false, the link over the call-up changed nothing (same screen, one grid, history kept), and the app opened on `/matches/1` still showed that grid. Expo's guide: https://docs.expo.dev/router/advanced/native-intent/ . That a falsy value leaves the app where it is comes from the SDK reference, as summarised by the fetch tool, and from `link/linking.js` of the installed expo-router 58.0.33, which calls the listener only with a non-empty value.

**Not checked:** Android, a physical device, and the fix in a build.

## SMALL-12: implementation and an impact the form missed (2026-11-30)

Code and tests in commit `8ea3a21` (local, not pushed). Red first: 10 of the 11 new tests failed because the app navigated on the link; the one about starting the app passed. `npm run verify` on that code (Implementer): exit 0, 379 suites and 4536 tests, every step passed, mutation testing skipped (no domain change).

**Open: the Maestro flows.** The form did not see that the flows in `e2e/` send `openLink` after `launchApp`, with the app running. With this change those links are ignored, so `us2-match-and-call-up`, `us3-interruption`, `us3-planning`, `us4-warnings`, `us5-subs` and `us5-undo-after-call-up` should fail. This comes from reading the YAML and the router; Maestro was not run, and `npm run verify` does not run it. Some Jest tests in `tests/e2e/` fix the current shape of those flows. A helper comment in `tests/support/duplicate-grid.ts` (`pushGrid`, "as an incoming link does") would also become false. Codex review, Security audit and PR wait for the developer's decision.

**SMALL-12 parked (Fernando, 2026-11-30, chat).** The branch `fix/other-match-link` stays local, with no PR, until there is disk space to adapt the six Maestro flows and run them. SEC-S11-1 stays open. SMALL-11 was merged on its own (PR 39, merge commit `7575068`). Before resuming: merge `origin/main` into the branch, extend the approved form with the flow changes (it needs a new approval), then run `npm run verify`, the flows, the Codex review and the Security audit.

## SMALL-12 resumed: the Maestro flows and the checks in a build (2026-11-30)

Disk space was freed and Fernando approved the form extension (chat). `origin/main` was merged into the branch. Flows and their text tests in commit `f2a6bca`.

- **Red first** (Test designer): 14 cases of `tests/e2e/` failed against the old flows. The case of the half-filled form moved, not removed, to `tests/e2e/us2-flow.interruption.test.ts` (line limit). One case is new (the link sent to the running app).
- **`npm run verify`** (orchestrator, with the flows): exit 0, 380 suites and 4537 tests; coverage 98.85 % statements, 95.68 % branches, 98.9 % functions, 99.13 % lines; every step passed, mutation testing skipped (no domain change).
- **Build:** `npx expo run:ios --configuration Release` with `LANG` and `LC_ALL` in UTF-8 (the first try failed in `pod install` without them). Maestro 2.12.1, iOS 27.2.

| Flow                     | Device                      | Result                            |
| ------------------------ | --------------------------- | --------------------------------- |
| `us3-interruption`       | iPhone 17                   | pass                              |
| `us2-match-and-call-up`  | iPhone 17                   | pass                              |
| `us3-planning`           | iPhone 17                   | pass                              |
| `us5-subs`               | iPhone 17                   | pass                              |
| `us5-undo-after-call-up` | iPhone 17                   | pass                              |
| `us4-warnings`           | iPad Pro 11-inch, landscape | **fail, before any changed step** |

`us3-interruption` includes the three links that start the app (99, abc, 01), the main risk of the form, and the link sent to the running app.

**`us4-warnings` is not verified.** It stops at `assertVisible: "Iker"`: iOS merges the row into "12, Iker". A copy outside the repository with only that selector changed to `".*Iker.*"` then stopped in the new-match form (`tapOn: ".*Iker.*"` after Hugo: element not found). Both steps are the same as on `main`; SMALL-12 changes only its header comment and its restart at the end, which was never reached, so its new steps there (`index: 0`) have not run. It was first run on the iPhone by mistake (it is a tablet flow) and failed at the same step. The flow needs its own fix; it was not changed here.

**By hand on the same build** (iPhone 17, taps sent by the simulator tool):

- SMALL-11: two quick taps on the match row, one Back: the list of matches.
- SMALL-12: with a change that «Deshacer» could revert, the call-up open and `planificadorperiodos://matches/999`: the call-up stayed; back on the grid «Deshacer» was enabled and reverted the change. A first attempt proved nothing (the tap on the cell was sent during the screen animation and was lost) and was repeated.

**Simulator data:** the Maestro flows clear the app data. The iPhone 17 app data was cleared without a copy, although the developer had been told another simulator would be used (the check of installed apps had failed unnoticed). What it held before matched what `us5-undo-after-call-up` leaves. The iPad data was copied before and restored after.

**Not checked:** Android (no emulator on this machine), a physical device.

## Codex review of SMALL-12 (2026-11-30)

Source: `specs/001-planificador-v1/codex-review.md`, generated by `scripts/review.sh specs/001-planificador-v1 origin/main` at commit `48498dd` (2026-11-30 22:12).

Findings, copied as reported by Codex:

- **Blocking:** none.
- **Important:** none.
- **Minor:** none.

Codex's review by category:

- Requirements and scope: no findings. SMALL-12 preserves RF-057; no unapproved functionality found.
- Constitution, layers and conventions: no findings.
- Tests: no deleted coverage or weakened behavioral assertions found; the US2 interruption case was moved and strengthened.
- Security: no new network calls, logging, SQL, dependencies or permissions.
- Explanations and reports: match the diff and disclose verification limits.
- Simplicity and efficiency: no findings.

Codex also reported that typecheck, lint, formatting, traceability, focused/skipped-test detection and diff whitespace checks passed. It reported that Jest could not execute because the read-only sandbox prevented creating its cache (`EPERM`), so full verification was not reproduced by Codex. It noted that the recorded `us4-warnings` failure occurs before the changed steps, leaving those steps unverified in Maestro, and that Android and physical-device validation remain pending.

Status of the findings: none open.

## Security audit of SMALL-12 (2026-11-30)

Security role, `git diff origin/main...HEAD` at `cdc2ff8`. Audited because the change touches navigation and deep links. Reference: OWASP MASVS (mainly MASVS-PLATFORM) and `docs/security.md`.

**Verdict:** no blocking, important or minor finding. **SEC-S11-1 is closed** for the case it describes, a link received by the running app: checked in Jest here and in an iOS Release build in "SMALL-12 resumed"; on Android only by reading code and generated configuration.

**"Audit of each change":**

| Item                                        | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dependencies, permissions, configuration    | The only change in `src/` is the new `src/app/+native-intent.ts`. No change to the package files, `app.json`, `app.config.js`, `plugins/`, `scripts/`, `.github/` or `osv-scanner.toml`. The prebuild and native items of the checklist were not re-run: none of their inputs changed.                                                                                                                                                                    |
| Data, logs, network                         | The function reads only `initial` and returns `path` unchanged or `null`. It stores and logs nothing, calls nothing and has nothing that can throw. No change in `src/data/`, `src/state/` or `src/domain/`. No `console`, network call or rule-disabling comment in the added lines of the diff.                                                                                                                                                         |
| Route parameters, writes and deletions      | No screen, parameter parser, write or deletion changes. A link that starts the app reaches the same routes as before; a link to the running app now reaches none. The change removes input paths and adds none.                                                                                                                                                                                                                                           |
| The Maestro flows and test helpers          | Only test code, with the made-up names of the existing flows. No secret or new external access.                                                                                                                                                                                                                                                                                                                                                           |
| `npm audit`, OSV-Scanner, gitleaks, Semgrep | Run again in this audit, as `scripts/verify.sh` runs them: all passed. `check-npm-audit` shows no unapproved high or critical advisory; OSV-Scanner reports no issues after the approved exceptions of `osv-scanner.toml` (unchanged); gitleaks found no leaks; Semgrep exited 0. `npm run verify` was not repeated; `npx jest tests/app/links-while-running tests/app/not-found` was run: 2 suites and 15 tests passed, with the working tree unchanged. |

**How the filter is wired (installed expo-router 58.0.33).** It was read in `getLinkingConfig.js`, `link/linking.js` and `fork/useLinking.native.js`.

- The file is found by its name at the root of `src/app/`. The start-up link passes through it with `initial: true`; every later `url` event passes with `initial: false`, and the router navigates only if the result is not empty.
- The router's own linking config supplies `subscribe`, which replaces the default React Native listener of `useLinking`. No other listener that navigates on a `url` event was found in the built package. Expo Router's iOS handoff subscriber sends its addresses as the same React Native event, so it is filtered too.
- No redirects or rewrites are configured. This matters because the router applies them before this function, and an external redirect would open its address first. If one is ever added, review this order.
- In-app navigation does not call the function.

**Links that start the app (`initial: true`), still followed.** The start-up state is built from one address, so it cannot stack the grids of two matches. What such a link can open is the same as before, and opening writes and deletes nothing (unchanged code). The cases where the system process is alive but the link counts as a start come from reading code; none was run. In all of them the navigation tree is built again, so they cannot put a second grid over an open one.

- **iOS:** the app uses the scene life cycle with `UIApplicationSupportsMultipleScenes: false`. On a cold start, `ExpoAppSceneDelegate` passes the link to the app delegate subscribers, which is where `getLinkingURL()` reads it. That native value is replaced by **every** later link, ignored ones included. So if React Native were started again in the same process (a scene disconnected and connected again, or a JavaScript reload), the last ignored link could be followed as the start-up link. In a Release build there is no developer reload and no over-the-air update library. The in-memory Undo history belongs to the screens that are being replaced; stored data does not change.
- **Android:** Expo's configuration introspection gives `MainActivity` `launchMode="singleTask"`, with the `VIEW` filter for `planificadorperiodos` and `exp+planificador-periodos`. So a link to a live activity arrives as a new intent, that is, a `url` event, which is ignored. The start-up link is read from the activity's own intent, which React Native's `onNewIntent` path does not replace. If the system destroyed the activity and kept the process, a new activity created by a link would follow it as a start. The activity is exported, as a launcher activity with a link scheme must be; another installed app that managed to restart it would lose at most the in-memory history, not stored data. The 150 ms limit of the router when it reads the start-up link on Android is unchanged: if it expires, the app opens on the list of teams.

**Dev client (debug builds only).** `expo-dev-launcher` handles its own `exp+planificador-periodos://expo-development-client/?url=…` links in native code, before JavaScript, so `+native-intent.ts` cannot filter them: they can still load a bundle while the app runs. By reading the code, an ordinary app link to a running project still goes on to JavaScript, where it is ignored, on both platforms. After a developer reload on iOS, the last link received can be followed as the start-up one (see above). SMALL-12 changes none of this. The release checks for dev-client residue (SEC-S10-1 and `docs/security.md`, "Before each release") stay open and are not affected.

**SEC-S11-1: closed.** The eight cases of the investigation (another or a missing match, on the grid, the call-up, the new-player screen and the details), the link to the same match over the call-up and an unknown address leave the screen, the stack and the Undo history as they were. The test helper fails if the link is not delivered to a registered listener, so an ignored link cannot pass by never arriving. The other half of the rule is covered too: a start on the address of a match opens its grid. "SMALL-12 resumed" records, in an iOS Release build, the manual check with a link to match 999 over the call-up, the ignored link in `us3-interruption` and its three links that start the app.

**Findings:**

- Blocking: none.
- Important: none.
- Minor: none.

**Not checked:** a simulator or device run in this audit (no native build), Android in an emulator or on a device (its manifest comes from configuration introspection, not from a prebuild or a built APK), a physical device, the restart cases described above, and built Release artifacts. `us4-warnings` stays unverified in Maestro, as recorded above. Run on Android before publishing: a link to another match with the app open, and a link that starts the app.

## Verification of SMALL-14 (2026-12-01)

Form `small-change-form-dependency-advisories.md`, approved by Fernando on 2026-12-01 (chat). Change in commit `b7c4f66` (`package-lock.json` and `osv-scanner.toml`). Verified on that commit, branch `fix/dependency-advisories`, from the worktree with `npm ci` on the new lockfile.

- **Red state before the change** (run by the Implementer, on the code of `main` before the commit):
  - `osv-scanner`: `GHSA-ghv9-86vm-4v8m` (`cross-spawn` 7.0.6, critical) and `GHSA-qxr8-q827-836c` (`glob` 13.0.7, medium). Exit 1.
  - `check-npm-audit`: `GHSA-ghv9-86vm-4v8m`. Exit 1.
- **`scripts/verify.sh`** (Verifier, on `b7c4f66`): exit 0, "All checks passed".
  - Types, lint: passed.
  - Format (Prettier): "All matched files use Prettier code style!".
  - Focused or skipped tests: none found.
  - Tests and coverage: 378 of 378 suites and 4525 of 4525 tests passed. Coverage: 98.85 % statements (1898/1920), 95.67 % branches (884/924), 98.89 % functions (629/636), 99.12 % lines (1709/1724).
  - Traceability: "Traceability OK (2 specs checked)".
  - Database schema and migrations (drizzle-kit): "Everything's fine".
  - Expo Doctor: 20/20 checks passed.
  - Mutation testing: skipped, no changes in `src/domain/`.
  - Dependencies: `npm audit` has no unapproved high or critical advisory. OSV-Scanner reads `package-lock.json` (1275 packages) and `osv-scanner.toml`, filters 9 vulnerabilities as approved exceptions (including `GHSA-qxr8-q827-836c` and its alias) and reports "No issues found". `GHSA-ghv9-86vm-4v8m` no longer appears.
  - Secrets (gitleaks): 329 commits scanned, no leaks found.
  - Static analysis (Semgrep): "All checks passed".
- **`npm ls cross-spawn --all`** (Verifier, on `b7c4f66`): exit 0. The only version in the tree is `cross-spawn@7.1.2`, reached through `execa`, `eslint`, `@expo/spawn-async`, `@react-native/debugger-shell`, `foreground-child` and `execa@5` (all "deduped" or single entries at 7.1.2). No 7.0.6 remains.
- **`FORCE_MUTATION=1`**: not run. The change does not touch `src/domain/` and the form does not ask for it.
- **Maestro flows in `e2e/`** (`us1-form-interruption.yaml`, `us1-teams-and-players.yaml`): not run. They need the app running on a simulator or device, and the form excludes a new device build because `package.json` and the app bundle do not change.

**Not covered** (as in the form): no device or simulator build, because `package.json` does not change and neither package was found in the Release bundle; nothing tried on Windows, where the `cross-spawn` fix applies; no Android check; no Maestro run. The Security review of the change and the Codex review (`scripts/review.sh`) are phase 8 and are not part of this section.

**Result:** green. The verification passes on `b7c4f66`. `GHSA-ghv9-86vm-4v8m` is fixed (`cross-spawn` 7.1.2). `GHSA-qxr8-q827-836c` is no longer reported because it is an approved exception in `osv-scanner.toml`, not a fix: `glob` 13.0.7 is still in the tree.

## Codex review of SMALL-14 (2026-12-01)

Source: `specs/001-planificador-v1/codex-review.md`, written by `scripts/review.sh specs/001-planificador-v1 origin/main` at commit `f8d7dce` (branch `fix/dependency-advisories` against `origin/main`).

**Verdict:** no blocking, important or minor findings. The review is approved for SMALL-14.

**Findings:**

- Blocking: none.
- Important: none.
- Minor: none.

Codex's category results (all "no findings"): RF/E implementation, coverage and scope; constitution, layers, conventions and glossary; test integrity; security (the `glob` exception includes justification, approval and an 89-day expiry); summary and task reports; simplicity, clarity and efficiency.

Codex also checked the dependency rationale against the upstream `cross-spawn` changelog and the `glob` advisory `GHSA-qxr8-q827-836c`.

**Validation limits reported by Codex:**

- Jest stopped before running the tests because the sandbox blocks cache writes. The recorded full verification was not reproduced by Codex; traceability alone does not prove that every existing RF/E assertion is sufficient.
- Network restrictions blocked fresh npm and OSV scans and CI inspection.

**Not checked by Codex:** a simulator or device run, Android, Maestro flows, and built Release artifacts.

## Security audit of SMALL-14 (2026-12-01)

Security role, `git diff origin/main...HEAD` at `3ab5d4b`. Audited because the change touches dependencies. Outside `specs/`, the diff changes only `package-lock.json` (3 lines of one entry) and `osv-scanner.toml` (one new exception and the date in the header).

**Verdict:** passed. No blocking or important finding. One minor finding, already on `main`.

**`cross-spawn` 7.1.2: no sign of a compromised release.**

| Check              | Result                                                                                                                                                                                                                                                                                                                                     |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Lockfile entry     | The URL is the registry's. The SHA-512 computed on the downloaded tarball is the `integrity` of the lockfile and of the registry. The installed `node_modules/cross-spawn` is identical to that tarball. `npm audit signatures`: 1509 verified registry signatures.                                                                        |
| Publisher          | `satazor`, the only maintainer, who also published 7.0.6. 7.1.1 and 7.1.2 record him as approver too (it looks like npm staged publishing).                                                                                                                                                                                                |
| Public source      | In 7.1.0, 7.1.1 and 7.1.2, the 9 published files are byte-identical to those of the GitHub tag of that version, and each tag points to the `gitHead` of the registry. All 13 commits from `v7.0.6` to `v7.1.2` have `satazor` as author.                                                                                                   |
| Install and files  | No `preinstall`, `install` or `postinstall`, no `bin`, no native code and no `hasInstallScript`. The new `prepare: husky` script does not run when npm installs a package from the registry. Same 9 files, same 3 dependencies and the same MIT licence as 7.0.6.                                                                          |
| Code against 7.0.6 | `index.js`, `enoent.js` and `LICENSE` are unchanged. The changes are in `parse.js`, `escape.js`, `resolveCommand.js`, `readShebang.js`, `package.json` and the README. No new module is required, and there is no network, `eval`, encoded text, long line or hidden character in the code (the only non-ASCII text is the author's name). |
| macOS and Linux    | `parseNonShell` returns at once when the platform is not Windows, before the new escaping, command resolution and shebang reading. The `readShebang.js` and `resolveCommand.js` changes are reached only from there (no other installed package imports `cross-spawn/lib`). This agrees with the form: behaviour changes only on Windows.  |
| Advisories         | OSV returns nothing for 7.1.2. Besides `GHSA-ghv9-86vm-4v8m`, the project's repository lists `GHSA-m6qr-m48x-3xhh` (medium, fixed in 7.1.0) and `GHSA-w3gc-668g-rf8f` (high, fixed in 7.1.1). 7.0.6 is in the range of all three and 7.1.2 in none. OSV did not have the record of `GHSA-w3gc-668g-rf8f` when it was queried.              |
| Tree               | `npm ls cross-spawn --all` shows only 7.1.2. The ranges asked for are `^7.0.6` and `^7.0.3`. It is in the non-dev tree (Expo tooling).                                                                                                                                                                                                     |

**Residual risk (accepted in the form).** The releases are 2 to 3 days old. None of them has a provenance attestation (7.0.6 has none either) and the Git tags are unsigned, so these checks show that npm and GitHub agree and that the code reads as the described fix; they cannot rule out a takeover of both of the maintainer's accounts. Nothing was run on Windows, and the correctness of the new escaping was not tested. The lockfile pins the checksum, so a different tarball would not install with `npm ci`. 8.0.0 is the `latest` tag and was not taken; 7.1.2 is the `7x` tag.

**Claims of the `glob` exception and of the form: confirmed.**

- `GHSA-qxr8-q827-836c` is medium, affects 13.0.5 up to the fix in 14.0.6, and no 13.x release follows 13.0.7. `jest-config`, `jest-runtime` and `@jest/reporters` ask for `^13.0.6`; nothing else asks for it.
- The lockfile marks `glob` 13.0.7 `devOptional`, not `dev`, although OSV-Scanner prints it as dev. A walk of the whole lockfile graph reaches it from the production dependencies, and no longer does when only the optional peer edge from `expo-router` to `@testing-library/react-native` is removed. So "only through that chain" is true.
- No file of `src/` outside the tests imports `glob`, `cross-spawn`, Jest or the testing library; every `expo-router` import is of its root, not of its testing entry.
- The Release `main.jsbundle` of 2026-12-01 (Hermes bytecode, built before the change) has no match for `braceExpandMax`, `windowsPathsNoEscape`, `braceExpand`, `GLOBSTAR`, `minimatch`, `globSync`, `cross-spawn`, `windowsVerbatimArguments`, `@testing-library` or `jest-config`; the control strings (`expo-router`, `drizzle`, `useLocalSearchParams`) are found. A string search supports the claim but is not a list of the bundled modules. No new build was made.
- Extra evidence, not in the form: the only three calls of `glob` in those Jest packages pass just `windowsPathsNoEscape`, never `ignore`, which is the affected option.

**Exception rules:** met. It has a reason; the expiry `2027-02-28T00:00:00Z` is a single full datetime with a zone, 89 days from 2026-12-01; and the approval is recorded in the form and in the reason (commit `08ba699`, before the change in `b7c4f66`).

**Checks run:** `osv-scanner` exits 0 with the exceptions. With an empty config it reports 9 vulnerabilities, all medium, all the already approved ones or the new one, and no `cross-spawn`. `check-npm-audit` passes. A full `npm audit`, with the dev dependencies, shows 34 moderate and no high or critical. gitleaks: 331 commits, no leaks. Semgrep was not run again: no scanned code changes, and it passed in the verification of `b7c4f66`.

**Audit checklist.** The justification is in the form, which takes the place of `plan.md` in a small change. `package.json`, `app.json`, `app.config.js`, `plugins/`, `src/`, `scripts/` and `.github/` do not change, so the items on permissions, network, logs, database, routes, deletions, backups and workflows are not affected and were not audited again.

**Findings**

- **SEC-S14-1 (minor, already on `main`, not introduced by SMALL-14):** the reason of the older exception `GHSA-3g3m-2fjr-6pw4` names "glob 10.5.0 and 13.0.7" and says the fix needs glob 14. Today that advisory covers versions below 13.0.7, so only 10.5.0 in this tree is affected. The exception is still needed; only its text is out of date. Correct it when that entry is next reviewed.

**How it was checked.** The tarballs were downloaded into a new empty directory of the scratchpad and only read, hashed, extracted and compared; nothing in them was run. The outside queries were for public package, advisory and repository data (npm registry, OSV and the GitHub API) and the usual `npm audit` and OSV-Scanner lists of package names and versions; no source code or personal data was sent.

## SMALL-13 · Verification (2026-12-01), not closed

**Maestro: passed.** The flow in the working tree (`shasum` of `e2e/us4-warnings.yaml`: `ce8b6965c386690b1cc2683dbf69b97f0f10cf9a`, the same before and after the runs) passed whole three times in a row on the iPad Pro 11-inch (M5), iOS 27.2, in landscape, on a new Release build made from this branch. Each run: exit 0 and no failed command, restart steps included. The orientation was set before each run with a Maestro file outside the repository; the screenshot after each run is 2420 × 1668.

The logs show where the four searches for «Iker» (matches 1, 3, 5 and 6) landed. The call-up of the form spans x 153 to 1057; the rows of the team screen are 1210 wide.

| Matches    | Element matched by `scrollUntilVisible`, in the three runs                |
| ---------- | ------------------------------------------------------------------------- |
| 1, 3 and 5 | x=153, 904 × 44: the call-up row                                          |
| 6          | x=201, 856 × 19: the name inside the call-up row, also read as an element |

Every tap on «Hugo» and «Iker» landed inside the form too, on the row or on the name inside it, and the four «10 convocados» checks passed. The new wait ended within about 2 seconds of the tap on «Nuevo partido».

The app data of the simulator was copied before the build and restored after the runs (`diff -r` without differences).

**`npm run verify`: not green.**

- Format failed first on the table of the small change form. Fixed (spaces and table rule only); `prettier --check .` passes.
- With the format step skipped in a scratch copy of the script, types, lint, focused tests, tests with coverage (380 suites, 4543 tests), traceability, database and Expo Doctor passed. Mutation testing was skipped: no domain change.
- Dependencies **fails**. `osv-scanner` and `check-npm-audit` report two advisories published on 2026-12-01: `GHSA-ghv9-86vm-4v8m` (`cross-spawn` 7.0.6, critical, command injection on Windows, fixed in 7.1.0) and `GHSA-qxr8-q827-836c` (`glob` 13.0.7, medium, fixed in 14.0.6; `osv-scanner` prints it as development only, but the lockfile does not mark it so). `package.json`, `package-lock.json` and `osv-scanner.toml` are identical to `origin/main`, so this change does not cause it. `gitleaks` and `semgrep`, run on their own, passed.

The flow and its tests are not committed until the verification is green. Handling the advisories changes dependencies, which the approved form excludes: it waits for the developer.

## SMALL-13 · Verification closed (2026-12-01)

The advisories were handled by SMALL-14 (PR 41, merged into `main` as `d7445c2`), and `main` was merged into this branch (`7ff939e`). The conflicts were only in the record files; both sides were kept whole, and `codex-review.md` took the version of `main`.

`npm run verify` is green with the flow and its tests, on the content committed right after: types, lint, format, focused tests, 380 suites and 4543 tests (statements 98.85%, branches 95.68%, functions 98.9%, lines 99.13%), traceability, database, Expo Doctor (20/20), dependencies, secrets and static analysis. Mutation testing was skipped: no domain change.

The Maestro runs above still count: `e2e/us4-warnings.yaml` is the same file (same `shasum`), and since that build the only change in `src/`, `app.json`, `plugins/` and the package files is the `cross-spawn` entry of the lockfile. No new build was made after the merge.

## Codex review of SMALL-13 (2026-12-01)

Source: `specs/001-planificador-v1/codex-review.md`, generated by `scripts/review.sh specs/001-planificador-v1 origin/main` at commit `c9a085d` (2026-12-01 17:05), branch `fix/us4-warnings-flow`. The diff against `origin/main` includes SMALL-12 (PR 40, not merged) as well as SMALL-13; this section covers both, and each finding is attributed below.

Findings, copied as reported by Codex:

- **Blocking:** none.
- **Important:** none.
- **Minor:** none.

Codex's review by category:

- RF/E implementation, tests and scope: no findings introduced. Traceability passes; changes follow the approved SMALL-12 and SMALL-13 forms.
- Constitution, layers, conventions and glossary: no findings.
- Test integrity: no deleted coverage or weakened behavioral assertions found. The US2 interruption test was moved and strengthened.
- Security: no new network calls, player logging, SQL, dependencies or permissions.
- Explanations and reports: no findings. Reports match the diff and disclose validation limits.
- Simplicity, clarity and efficiency: no findings. Codex notes that production behaviour changes through one small routing hook; it does not report this as a finding.

Attribution: there are no findings, so none belongs to SMALL-13 or to SMALL-12 files.

Codex's validation: TypeScript, ESLint, changed-file formatting, traceability, focused/skipped-test detection and diff whitespace checks passed. Jest did not run: the read-only sandbox prevents cache writes (`EPERM`). Full verification and the recorded Maestro runs were not reproduced by Codex. Android and physical-device checks remain pending.

Verdict: no blocking findings. Status of the findings: none open.

## Verification of SMALL-15 (2026-12-01)

Form `small-change-form-dependency-advisories-2.md`, approved by Fernando on 2026-12-01 (chat), including the `minimatch` exception. Change in commit `0e02317` (`package-lock.json` and `osv-scanner.toml`), branch `fix/dependency-advisories-2`. Verified on the lockfile and exception of that commit, in the worktree after `npm ci`.

- **Red state before the change:** `osv-scanner` on `main` (`1b6fe9c`) reported 5 entries: `GHSA-37g9-w4hg-h9qr` (`ws` 7.5.13 and 8.22.2, high), `GHSA-c859-jr93-m5j4` (`minimatch` 10.2.6 and 9.0.9, medium) and `GHSA-6jpm-p5cq-9q44` (`terser` 5.51.2, medium). `check-npm-audit` passed.
- **`npm run verify`:** exit 0, "All checks passed".
  - Types, lint, format (Prettier), focused or skipped tests: passed.
  - Tests: 380 of 380 suites and 4543 of 4543 tests passed. Traceability OK (2 specs checked).
  - Database schema and migrations: "Everything's fine". Expo Doctor: 20/20.
  - Mutation testing: score 94.92 (threshold 80). It ran because the verification forces it when the CI does; `src/domain/` does not change.
  - Dependencies: `npm audit` has no unapproved high or critical advisory. OSV-Scanner reads 1274 packages, filters the approved exceptions (including the new `GHSA-c859-jr93-m5j4`) and reports "No issues found".
  - Secrets (gitleaks): no leaks. Static analysis (Semgrep): "All checks passed".
- **Not run:** a device or simulator build and the Maestro flows (`package.json` and the app do not change); nothing on Windows.

**Result:** green. `GHSA-37g9-w4hg-h9qr` and `GHSA-6jpm-p5cq-9q44` are fixed (`ws` 7.5.14 and 8.23.1, `terser` 5.51.4). `GHSA-c859-jr93-m5j4` is not fixed but an approved exception: `minimatch` 9.0.9 and 10.2.6 are still in the tree.

## Codex review of SMALL-15 (2026-12-01)

Source: `specs/001-planificador-v1/codex-review.md`, written by `scripts/review.sh specs/001-planificador-v1 origin/main` at commit `0e02317`.

**Verdict:** no blocking findings.

- **Important, fixed:** the commit had no verification output in `review.md` and no explanation in `summary.md` (rules 13 and 17). Both sections are now in the PR.
- **Minor, fixed:** the form did not list the Expo CLI copy of `ws` (8.23.0 to 8.23.1). It does now.

Codex validated types, lint, traceability, focused or skipped tests and an in-memory Metro/Terser source-map check. It could not run the full verification, fresh vulnerability scans or the CI; those are the local `npm run verify` above and the CI of the PR.

## Security audit of SMALL-15 (2026-12-01)

Security role, commit `0e02317`. Audited because the change touches dependencies.

**Verdict:** passed. No blocking or important finding.

- **Lockfile:** four entries change, only `version`, `resolved` and `integrity`: `ws` 7.5.13 to 7.5.14, `ws` (jsdom) 8.22.2 to 8.23.1, `ws` (Expo CLI) 8.23.0 to 8.23.1 and `terser` 5.51.2 to 5.51.4. No package is added or removed and no install script appears. The URLs are the registry's and all four checksums match `npm view <package> dist.integrity`. `package.json`, `src/` and `app.json` do not change.
- **Exception `GHSA-c859-jr93-m5j4`:** meets `docs/security.md` (reason, approval of 2026-12-01 in the form, `effectiveUntil = 2027-02-28T00:00:00Z`, 89 days). The fix, `minimatch` 11.0.8, exists but no dependent accepts a major version; nothing in `src/` or `package.json` uses `minimatch`.
- **Checks run:** `osv-scanner` "No issues found"; `check-npm-audit` passes; full `npm audit` has no high or critical advisory.
- **Minor, fixed:** the form omitted the Expo CLI copy of `ws` (same as the Codex finding).
- **Residual risk (accepted in the form):** `ws` 8.23.1 was published on 2026-11-27, four days before the change; the checksum matches the registry and there are no install scripts.

## Android check of the double tap and of the links to the running app (2026-12-01)

Done by the assistant on `main` at `592a889` (after PR 39, 40 and 43), with a Release build (`npx expo run:android --variant release`, built for `arm64-v8a` only to save disk) on a new emulator `Medium_Phone_API_37.0` (Google Play system image `android-37.0`, arm64). No code or configuration changed. It closes the Android part left open by "Investigation of F-SMALL-9", "Implementation and verification of SMALL-11" and the Security audit of SMALL-12 («Run on Android before publishing»).

**Data.** The emulator was new. The Maestro flow `e2e/us5-undo-after-call-up.yaml` was run on it first (it passed, all steps, including the restart at the end), and it left the team «Alevín A», six players and one match «Local – Visitante» with the call-up of five.

**Double tap** (Maestro `doubleTapOn`, a flow written for this check in the scratchpad and not added to the repository):

| Check                                                       | Result                                                                           |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------- |
| «Todos los partidos»: double tap on the match row, one Back | **Pass.** The list of matches again; the grid («Deshacer») is not on the screen. |
| Team screen: double tap on the match row, one Back          | **Pass.** The team screen again («Partidos» visible); no grid.                   |

**Links to the running app** (`adb shell am start -a android.intent.action.VIEW -d <link>`, with the app on the call-up screen of the match). Android answered «intent has been delivered to currently running top-most instance» in both cases, so the intent reached the running activity.

| Link                                                | Result                                                                                                            |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `planificadorperiodos://matches/999`                | **Ignored.** The call-up screen stayed as it was (same texts before and after).                                   |
| `planificadorperiodos://matches/1` (the open match) | **Ignored.** The call-up stayed; one Back went straight to the grid of the match (a single grid, with the marks). |

**Links that start the app** (`force-stop` first): `matches/1` opens the grid of the match; `matches/999` shows «No se ha encontrado: puede que se haya borrado.»; `abc` shows «Pantalla no encontrada». One Back leaves the app in each case, as expected with a one-screen stack.

**Not checked:** the same double tap on the code before SMALL-11 (to see the second grid appear on Android; there is no such build here), how fast a finger must be (Maestro's double tap is fast, but it is not a finger), a physical Android device, the Android tablet, and an «Undo after the double tap» sequence with a real mark. The Android links were sent with `adb`, as Android delivers them; no other app or notification was used.

**Disk.** The first Release build filled the disk (all four ABIs); `~/Library/Developer/Xcode/DerivedData` (10 GB) was deleted with Fernando's yes to make room. The emulator was shut down and `android/` deleted afterwards.

## Codex review of SMALL-17 (2026-12-02)

Source: `specs/001-planificador-v1/codex-review.md`, written by `scripts/review.sh specs/001-planificador-v1` at commit `eb1cebe` (branch `fix/player-form-keyboards`, against `main`). The file is overwritten on each run, as in earlier reviews, so the previous review text is only in git history.

**Verdict:** no blocking findings. One important finding, now fixed.

- **Important, fixed (2026-12-02):** the form `small-change-form-player-form-keyboards.md` (line 28) lists the planned checks, but the branch recorded no verification results in `review.md` and no explanation in `summary.md` (rules 13 and 17). Both are now written (see "Verification of SMALL-17" and `summary.md`). **Fix asked:** record the actual `scripts/verify.sh` output in `review.md` and add the implementation explanation to `summary.md`.
- **Minor:** no findings.

Codex validated traceability (88 RF and 33 E IDs), focused or skipped tests, formatting, diff whitespace and lint. Jest could not run in the read-only sandbox (cache writes forbidden), and the typecheck reported an error at `tests/app/not-found.test.tsx:92`, which Codex describes as unchanged by this branch. Full verification and native keyboard behaviour remain unverified.

## Verification of SMALL-17 (2026-12-02)

Form `small-change-form-player-form-keyboards.md`, approved by Fernando on 2026-12-02 (chat). Change in commit `eb1cebe` (branch `fix/player-form-keyboards`): `src/ui/player-form.tsx` (`autoCapitalize="words"` on the name, `keyboardType="number-pad"` on the number) and three tests.

- **Red state before the change:** the 3 new tests failed on `undefined` props (`keyboardType` of the number field in `new-player.form.test.tsx` and in `player-screen.edit.test.tsx`, `autoCapitalize` of the name field in `new-player.form.test.tsx`).
- **Tests after the change:** the 3 new tests pass; the full run with coverage passes: 380 suites, 4546 tests.
- **Checks run by hand** (the steps of `scripts/verify.sh`, excluding `.claude/**`): types OK (with the generated `.expo/types/router.d.ts` moved aside), ESLint with `--max-warnings 0` OK, Prettier OK, no focused or skipped tests, traceability OK (2 specs checked), `npm audit` no unapproved high or critical advisory, OSV-Scanner no issues, gitleaks no leaks, Semgrep clean. Mutation testing skipped: `src/domain/` does not change.
- **`scripts/verify.sh` as written did not pass in this local checkout, for three reasons outside the change:**
  1. Types: `tests/app/not-found.test.tsx:92` fails with TS2345 because of the local, gitignored `.expo/types/router.d.ts` (generated at 20:10 on 2026-12-02), which `typedRoutes` turns into an error for `router.push("/esta-direccion-no-existe")`. A clean checkout in the CI should not have the file.
  2. Lint: ESLint also reads the stale worktree `.claude/worktrees/adoring-lalande-9825e8/` (a `no-undef` error in its `jest.config.js`).
  3. Expo Doctor: 19 of 20 checks pass; the failing one is the package versions (`@expo/ui`, `expo`, `expo-router` one patch behind in the installed `node_modules`).
     The CI of the PR is the full run on a clean checkout.
- **Not run:** a device or simulator build. The keypad and the capital letters need the real keyboard: check on the iPad. Android keyboards are not covered.

**Result:** green on every check that could run here; the full `verify.sh` is left to the CI of the PR.

## Verification of SMALL-18 (2026-12-02)

Form `small-change-form-expo-sdk-58-patches-3.md`, approved by Fernando on 2026-12-02 (chat). Change: `package.json` and `package-lock.json` produced by `npx expo install --fix`, branch `fix/expo-sdk-58-patches-3`. Verified in a temporary clean worktree of the dependency change after `npm ci` (the working copy cannot run the full verification: a stale worktree under `.claude/worktrees` breaks lint and a gitignored `.expo/types/router.d.ts` gets in the way).

- **Red state before the change:** on `main` (`f608ed5`) `npx expo-doctor` failed 1 of 20 checks ("packages match versions required by installed Expo SDK", 19/20): `@expo/ui` 58.0.30 (expected ~58.1.0), `expo` 58.1.0 (expected ~58.1.1) and `expo-router` 58.0.33 (expected ~58.0.34). Nothing else changed in the project.
- **What moved:** `package.json` has only those three lines: `expo` ~58.1.0 to ~58.1.1, `expo-router` ~58.0.33 to ~58.0.34, `@expo/ui` ~58.0.30 to ~58.1.0. In `package-lock.json` 76 entries changed (version, URL and checksum; nothing in `ws` or `terser`, which stay at 7.5.14, 8.23.1 and 5.51.4):
  - Expo's own: `@expo/ui` 58.0.30 to 58.1.0, `expo` 58.1.0 to 58.1.1, `expo-router` 58.0.33 to 58.0.34, `@expo/cli` 58.1.22 to 58.1.23, `@expo/router-server` 58.0.24 to 58.0.25, `@expo/metro` 58.0.0 to 58.1.0, `@expo/metro-config` 58.0.24 to 58.0.25, `@expo/metro-file-map` 58.0.7 to 58.0.8, `@expo/metro-runtime` 58.0.17 to 58.0.18, `babel-preset-expo` 58.0.27 to 58.0.28, `expo-file-system` 58.0.15 to 58.0.16, `expo-modules-core` 58.2.0 to 58.2.1, `expo-server` 58.1.0 to 58.1.1.
  - `@babel/*`: 32 entries to 7.29.17 (from 7.29.7, .11, .13, .14 and .15).
  - Others: `noxcturnal` and its 8 platform binaries `@noxcturnal/noxcturnal-*` 0.1.14 to 0.2.2 (a minor release, dependency of `@expo/metro-config`), `postcss` 8.5.33 to 8.5.34, `source-map-js` 1.2.4 to 1.3.0.
  - New entries: a nested Metro 0.88.1 under `@expo/metro` (`metro` and 11 `metro-*` and `ob1` packages, `flow-estree` and `flow-parser` 0.340.0, `@expo/metro/metro-config` and `metro-runtime` moved from 0.87.1 to 0.88.1), plus `@types/connect` 3.4.38, `@types/source-map` 0.5.2 and `@types/ws` 7.4.7. The top-level Metro (0.87.x) stays.
- **After the change:** `npx expo install --check`: "Dependencies are up to date". `npx expo-doctor`: 20/20 in the clean worktree (18/18 in the working copy, which skips two checks).
- **`scripts/verify.sh`:** exit 0, "All checks passed".
  - Types, lint, format (Prettier), focused or skipped tests: passed.
  - Tests: 380 of 380 suites and 4543 of 4543 tests passed (including `date-time-field`). Coverage: statements 98.85%, branches 95.68%, functions 98.9%, lines 99.13%. Traceability OK (2 specs checked).
  - Database schema and migrations: "Everything's fine". Expo Doctor: 20/20.
  - Mutation testing: skipped, no domain changes.
  - Dependencies: `npm audit` has no unapproved high or critical advisory; OSV-Scanner filters the approved exceptions and reports "No issues found". Secrets (gitleaks): no leaks. Static analysis (Semgrep): "All checks passed".
- **Not run:** a device or simulator build and the Maestro flows. No Android emulator is available on this machine (`emulator` is not installed and `adb devices` lists nothing), so the Android date and time pickers (`@expo/ui`, `src/ui/date-time-field-android.tsx`) were not checked on a device. Nothing on Windows.

**Result:** green. The three packages are at the versions Expo asks for. Residual risk: all the new versions are hours old (same as SMALL-15).

## Codex review of SMALL-18 (2026-12-02)

Source: `specs/001-planificador-v1/codex-review.md`, written by `scripts/review.sh specs/001-planificador-v1` at commit `9798dba`.

**Verdict:** no blocking findings.

- **Important:** none.
- **Minor, fixed (2026-12-02):** the SMALL-18 form, line 21, linked to `small-change-form-expo-sdk58-patches.md`, which does not exist. The right name is `small-change-expo-sdk58-patches.md`; the link is corrected.

Codex validated types, lint, traceability, focused or skipped tests, formatting and offline dependency compatibility. It could not run the full verification (Jest could not write its cache in its read-only environment), nor the fresh vulnerability scans, native builds, device tests or CI. Those are the local `npm run verify` above and the CI of the PR.

## Security audit of SMALL-18 (2026-12-02)

Security role, commit `9798dba` (branch `fix/expo-sdk-58-patches-3`, form `small-change-form-expo-sdk-58-patches-3.md`). Audited because the change touches dependencies. The assistant corrected the counts in the Security role's report against `git diff main -- package-lock.json` (58 moved and 18 new, 76 in all).

**Verdict:** passed. No blocking or important finding. One accepted residual risk (new versions only hours old, see below).

- **Scope:** `package.json` changes only `@expo/ui` ~58.1.0, `expo` ~58.1.1 and `expo-router` ~58.0.34. In `package-lock.json` 76 entries change: 58 moved to a new version and 18 are new (nothing removed), as listed in "Verification of SMALL-18". The 18 new entries are 13 nested Metro 0.88.1 packages under `@expo/metro` (`metro`, 11 `metro-*` and `ob1`), `flow-estree` and `flow-parser` 0.340.0, and `@types/connect` 3.4.38, `@types/source-map` 0.5.2 and `@types/ws` 7.4.7. The nested `metro-config` and `metro-runtime` of `@expo/metro` moved from 0.87.1 and are counted among the moved. Every dependency the new entries ask for (`flow-enums-runtime`, `invariant`, `nullthrows`, `terser`, `ws`, and so on) was already in the lockfile, so no unlisted package comes in. `src/`, `app.json`, workflows and `osv-scanner.toml` do not change.
- **Registry and checksums (scripted, all 76):** every `resolved` URL is `https://registry.npmjs.org/<pkg>/-/<file>-<ver>.tgz` and equals the registry's `dist.tarball`. Every lockfile `integrity` equals `npm view <pkg>@<ver> dist.integrity`: 76 of 76, 0 mismatches. The whole lockfile has 1650 `resolved` entries and none points outside `registry.npmjs.org`.
- **Install scripts:** none gained one. The lockfile diff has no `hasInstallScript` line (the file keeps the same 5 older entries it had before). The registry metadata of all 76 versions has no `preinstall`, `install`, `postinstall` or `prepare` script and no `gypfile`. `@expo/ui` 58.1.0 has a `precompile-android` script, which npm never runs on install, and its only dependency (`sf-symbols-typescript`) is unchanged.
- **Publishers:** 66 of the 76 are published by "GitHub Actions" through npm trusted publishing (OIDC). All 32 `@babel/*` entries, the 13 Expo packages (apart from `@expo/metro`), the nested Metro 0.88.1 packages and `postcss` also carry provenance attestations. The exceptions are:
  - `@expo/metro` 58.1.0 and `noxcturnal` 0.2.2: published with the account `philpl`, who is a maintainer of `@expo/metro` alongside 12 Expo accounts and published `@expo/metro` 58.0.0 as well. The Expo packages (including `@expo/metro-config`, which depends on `noxcturnal`) ship from CI.
  - `flow-estree` and `flow-parser` (account `flowtype`, Meta's long-standing maintainers), the three `@types/*` (account `types`, Microsoft's DefinitelyTyped publisher) and `source-map-js` 1.3.0 (account `7rulnik`, its sole maintainer, who also published 1.2.4).
- **`noxcturnal` 0.2.2 and its 8 platform packages (special attention):**
  - What it is: "Native-backed JavaScript transform runtime with visitor ergonomics", MIT, repository `github.com/expo/noxcturnal` (public, created 2026-07-23, last push 2026-12-01T21:34Z, 10 stars). It is Expo's own project (Oxc-based, with a React Compiler pass), and `@expo/metro-config` 58.0.25 depends on `^0.2.2` (it was `^0.1.14`) to transform JavaScript in Metro.
  - Who: maintainer `philpl` only; the package was created on 2026-08-03. The main package and the 8 platform packages (`@noxcturnal/noxcturnal-*`: darwin-arm64, darwin-x64, linux-arm64-gnu, linux-arm64-musl, linux-x64-gnu, linux-x64-musl, win32-arm64-msvc, win32-x64-msvc) are published by GitHub Actions trusted publishing; there are no npm provenance attestations. 0.2.0, 0.2.1 and 0.2.2 were published on 2026-12-01 at 03:33Z, 18:30Z and 21:35Z, so 0.2.2 is about 1 day old; versions go back to 0.1.0 (2026-08-18) with a regular cadence.
  - Install scripts: none, in the registry metadata and in the tarballs read (`scripts: {}` in the three platform packages; the main package's `package.json` has only development scripts). Nothing runs at install time.
  - Contents: the main package (8 files, about 400 KB) is `dist/noxcturnal.js/.mjs/.d.ts` plus maps, README and LICENSE. Its JavaScript requires only `@babel/code-frame`, `node:path`, `node:crypto` (and `node:url` and `node:module` in the ESM build): no `child_process`, `eval`, `new Function` or network call. Its dependencies are `@babel/code-frame` and `@oxc-project/types` 0.154.0 (already in the lockfile, unchanged). The platform packages hold one native addon each (`.node`, 10 to 12 MB: Mach-O arm64, ELF x86-64 stripped, PE32+ DLL), restricted by `os`/`cpu`/`libc`, no dependencies and the same repository URL. A string scan of the darwin binary found no URL, shell or networking library marker (indicative only, the binaries were not reverse-engineered). The tarballs downloaded (main, darwin, linux and win packages) have the same sha512 as the lockfile.
  - Context: 0.1.14 (published 2026-11-16) was already in `main`, so the supply-chain exposure (a native addon loaded by Metro on the developer's machine and in CI during bundling) is not new, it moves from 0.1.14 to 0.2.2. It does not ship in the app bundle and does not touch user data.
- **Nested Metro 0.88.1:** `@expo/metro` 58.1.0 now carries its own Metro 0.88.1 next to the Metro 0.87.x still used at top level (published 2026-11-26 by GitHub Actions with attestations). No install script. `metro` and `metro-symbolicate` declare `bin` entries, but they live under `@expo/metro/node_modules` and do not touch the root `.bin`. The new leaf packages `flow-estree` and `flow-parser` 0.340.0 (Meta, published 2026-11-12, MIT, no scripts) and `@types/connect`, `@types/source-map` and `@types/ws` (type definitions only, published in 2017, 2021 and 2023, no scripts) are build-time dependencies of the bundler and are not shipped in the app.
- **Publish dates (note, as in the earlier audits):** 71 of the 76 versions are under 14 days old; only five (the 3 `@types/*` and the 2 `flow-*`, all older than 20 days) are not. By date: 44 on 2026-12-02 (the 12 Expo packages between 15:42Z and 15:49Z, `@expo/ui` 58.1.0 at 15:45Z, `expo` 58.1.1 at 15:47Z; the 32 `@babel/*` 7.29.17 between 17:14Z and 17:27Z), 9 on 2026-12-01 (`noxcturnal` and its 8 binaries, about 1 day), 1 on 2026-11-29 (`source-map-js` 1.3.0), 2 on 2026-11-27 (`postcss` 8.5.34, `@expo/metro` 58.1.0), 15 on 2026-11-26 (Metro 0.88.1) and 5 older ones. Nothing is flagged as odd: they are patch or minor releases of already-installed lines, from their usual publishers.
- **Checks run:** `npm audit --omit=dev` through `scripts/check-npm-audit.mjs`: "no unapproved high or critical advisories" (exit 0). Full `npm audit`: 34 moderate (all in dev tooling or already excepted: Jest, ESLint, Stryker, drizzle-kit, glob, minimatch, qs, esbuild), 0 high and 0 critical; none involves a package this change adds or moves. `osv-scanner scan source --lockfile=package-lock.json`: "No issues found" (11 vulnerabilities filtered by the existing exceptions, with expiry between 2027-02-08 and 2027-02-28; no exception is added, changed or needed). Gitleaks on `main..HEAD`: no leaks.
- **Not audited / limits:** the JavaScript of each Expo, Metro and Babel release was not diffed against its predecessor, and the native binaries of `noxcturnal` were not reverse-engineered; trust rests on checksums, publisher (GitHub Actions through OIDC, attestations where present), absence of install scripts, and `scripts/verify.sh` green in "Verification of SMALL-18". The `@expo/ui` 58.1.0 Android pickers were not checked on a device (no emulator).

**Residual risks (accepted in the form):**

1. 71 of the 76 versions are under 14 days old and 44 of them are about 8 hours old (a compromised or faulty release could not yet have been reported). Mitigations: official packages from CI with attestations, checksums equal to the registry, no install scripts, and only `@expo/ui`, `expo`, `expo-router` and `expo-modules-core` among them are in the app; the rest is the dev toolchain.
2. `noxcturnal` is a young native addon, loaded by Metro during bundling on developer and CI machines, with a single maintainer account; it already ran in `main` at 0.1.14. It stays a build-tool risk and does not enter the app bundle.
3. `@expo/ui` 58.1.0 is a minor release in a package the app does use at runtime (`src/ui/date-time-field*.tsx`); its changelog lists only Android items and none about the pickers, but the Android check on a device is still open. It is a functional risk, not a security one.
