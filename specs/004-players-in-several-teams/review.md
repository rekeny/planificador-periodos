# Review · 004 Players in several teams

## Pre-implementation analysis (phase 4)

First pass on 2026-12-26, by the reviewer subagent with a clean context. The commit was not recorded (this pass had no shell). Inputs: `spec.md` (Clarified), `plan.md` and `tasks.md` (Draft), `docs/decisions/ADR-011-players-in-several-teams.md` (Proposed), ADR-004, `AGENTS.md`, `docs/constitution.md`, `docs/architecture.md`, `docs/security.md`, `.agents/roles/reviewer.md`, specs 001 and 003 (RF-016, RF-073 and the order of a team's code), and the code the plan makes claims about: `src/data/database.ts`, `schema.ts`, `player-repository.ts`, `team-repository.ts`, `team-import-repository.ts`, `migrations/0000_*.sql`, `src/state/team-share.ts`, `src/state/squad-store.ts`, `src/ui/team-delete-actions.tsx`, `src/i18n/es.json`, `scripts/bundle-migrations.mjs`, `tests/support/test-database.ts`, `tests/data/migration-sql.test.ts` and the tests of `src/data/database*.test.ts`.

No blocking finding. Eight important findings should be fixed (or accepted by Fernando as pending) before approval; the rest are minor.

| #    | Finding                                                                                                                                                                           | Severity  | Status |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------ |
| P-01 | T007 installs the migration on Fernando's real data before T008's Codex and Security review, with no backup and no way back                                                       | Important | Open   |
| P-02 | T013 changes the type of `teamContents`, which `team-delete-actions.tsx` and `edit.tsx` still read as `{ players, matches }`: the commit cannot pass `typecheck`                  | Important | Open   |
| P-03 | E-110 lists «Cadete B» as "Eva 10 and Juan 7", against RF-016 (Juan 7 first); T009 repeats it                                                                                     | Important | Open   |
| P-04 | Tests of closed specs that T002 and T003 must change are not all named (rule 4), and one of them inverts an assertion (foreign keys on before the first `CREATE`)                 | Important | Open   |
| P-05 | Question 3 (the empty team's message) is a behaviour change of spec 001 that no "Changes to spec 001" line and no example states; T020 has no fixed "Done when" for it            | Important | Open   |
| P-06 | The data-migration exception is bounded in words and by one test of 0002 only; nothing checks later data migrations or that a committed migration is never edited                 | Important | Open   |
| P-07 | Between T003 and T005 the guard test of the frozen QR codes and the exported `migrateTestDatabase` can reproduce or hide the danger; the plan does not say how they change        | Important | Open   |
| P-08 | The plan's "Files" list and T013 omit files the tasks touch (`edit.tsx`, `team-repository.ts` in D2, `player-form.tsx`)                                                           | Important | Open   |
| P-09 | No runtime `PRAGMA foreign_key_check`: the reason given (principle 6) is weak; the real reason (it would run after `COMMIT`) is not written, and the device data is never checked | Minor     | Open   |
| P-10 | `openTeam` makes the whole team screen `notFound` if the extra read of every team's players fails                                                                                 | Minor     | Open   |
| P-11 | T004, T005 and T011 are likely over three hours                                                                                                                                   | Minor     | Open   |
| P-12 | E-122's second half and RF-136's "deactivated in this team is not listed" have no D2 task or scenario named                                                                       | Minor     | Open   |
| P-13 | ADR-004's counter edit is planned (T001), not made; its approval is not one of the plan's questions                                                                               | Minor     | Open   |
| P-14 | `docs/architecture.md` still says `.prettierignore` leaves out "the migrations that drizzle-kit generates"; ADR-011 and T001 do not touch it                                      | Minor     | Open   |
| P-15 | Stale wording in the spec: E-101 says "(proposal, D135)" after D135 was answered                                                                                                  | Minor     | Open   |

### P-01 · A real-data install before the review, with no way back

The task order is T006 (simulator and emulator), T007 (Fernando's iPhone, real data), T008 (Codex, Security, PR). The migration is the one irreversible step of the spec: a rebuilt `players` cannot be read by an older build, and by principle 5 there is no backup. Codex and Security (phase 8) come after the device test, so a blocking finding in the migration would be found after it already ran on the data that matters. The plan's own reason for D1 ("puts it in front of Codex, Security and Fernando's real data on its own, with a small diff") lists the review first, and `AGENTS.md` puts the device test in phase 9, after phase 8. Spec 003 had the same order, but there nothing could destroy data.

Fix: move the device test of the real data after the Codex and Security review. For example T007 becomes "Codex and Security review of D1", T008 "device test on the iPhone", and a last task "summary and PR"; or keep the numbers and write in T007 that it starts only after `codex-review.md` and the Security audit have no open blocking finding. Fernando decides question 4 (copy of the data) with this in view. Option A of question 4 puts children's names on the Mac outside the app, which principle 3 words as "the only way data leave the device is the QR code"; the plan says so itself. It is the developer's own tool and not an app behaviour, but it should be his explicit choice, and deleted after the test.

### P-02 · T013 breaks `typecheck` until T020

`src/ui/team-delete-actions.tsx` declares `TeamContentsCount { players, matches }` and `edit.tsx` passes `store.getState().teamContents(id)` to it. T013 changes the store's `teamContents` to `TeamDeletion | null` (`deletedPlayers`, `keptPlayers`, `matches`), but its files do not include `team-delete-actions.tsx` or `edit.tsx`; they change in T020. Every task must end with `verify.sh` green (one commit per task).

Fix: T013 also does the minimum in the UI (maps `deletedPlayers` to the old `players` field, no new text), or T013 keeps the old shape and adds the new one next to it and T020 switches; or merge the UI part of T013 into T020 and make T013 data and domain only. Record the choice in T013.

### P-03 · E-110 orders «Cadete B» against RF-016

RF-016 sorts by the numeric value of the number, then name, and RF-136 says players in a group are sorted as RF-016. E-110 says the group «Cadete B» "lists Eva 10 and Juan 7"; sorted, it is Juan 7, Eva 10 (E-101 shows «Cadete B» as "Juan 7, Eva 10"). T009's "Done when" copies the wrong order, and the property "groups and players are sorted" would contradict it.

Fix (Specifier, a wording change, no new decision): E-110 and T009 read «Cadete B» with Juan 7 and Eva 10.

### P-04 · Tests of closed specs that change are not all named

Rule 4 of `tasks.md`: a test of specs 001–003 that has to change is named in the commit body, keeps its IDs and loses no assertion without a stronger one. Found in the code:

- `src/data/database.test.ts`, "RF-011 RF-082: both pragmas are set before the migrations run": it requires `pragma foreign_keys = on` before the first `create table`. With T002 foreign keys are `OFF` before the migrator and `ON` after the last statement, so the assertion inverts. The replacement must be stronger: `OFF` before the first `CREATE`, `ON` after the last migration statement, and none of the two inside the migrations. T002 says "the order of the statements" but does not name this test.
- `database.test.ts`, `database.devtools.test.ts` and `src/state/database-ready.test.ts` assert `appliedMigrations()` equal to 1 or 2: with T003 they become 3 or 4 (a new install runs four, then two launches). `FIVE_TABLES` in `database.test.ts` and `counts(db)` of the fixtures change with the sixth table. `tests/data/database-fixtures.ts` builds from `bundle.journal`.
- `tests/data/migration-sql.test.ts`: T003 says it keeps every assertion for the five old tables, and T005 removes the `players.team_id` and `players.is_active` columns and the cascade of `team_id`. The removal is unavoidable; say in T005 which assertions leave and which ("`players` has exactly `id`, `name`, `number`") replace them. "Keeps every assertion" in T003 and "players has three columns" in T005 must not contradict.
- `tests/data/test-database.test.ts` and `database.test.ts` insert `players (team_id, …)` by SQL; they change in T005.

Fix: list them in T002, T003 and T005 with the replacement assertion.

### P-05 · The empty team's message

RF-143: "When no player will be deleted, it names only the matches", and D145 A keeps «sus 0 partidos». A team with no players also deletes no player, so its text changes from today's «sus 0 jugadores y sus 0 partidos» (spec 001 RF-015). The spec presents this as "consistent with today" (D145) and "Changes to spec 001" does not list the change; no example gives the text for a team with no players (E-121 mentions "with no match either" only for a team whose players stay). The plan applies RF-143 literally and asks Fernando (question 3). Until he answers, T020's "Done when" ("reads as question 3 decides") is not testable, and the Test designer has no example.

Fix: answer question 3 before approval. If the new text stays, the Clarifier adds one example (an empty team, with and without matches) and a line to "Changes to spec 001". If today's text stays for a team with no players, RF-143 and `teamDeletion` need that case (a team with zero players counts as "players to delete: 0, no player kept" and keeps «sus 0 jugadores»). Either way it is a decision, not something left to the Implementer (rule 6).

### P-06 · The hand-written migration is bounded only for 0002

ADR-011 decision 2 is clear: created by `drizzle-kit generate --custom`, only `INSERT … SELECT` and `UPDATE`, tested on real-shaped data, never edited afterwards. It also changes the two texts it overrides (the `db:generate` row of `AGENTS.md` and a new row; a "Migrations" bullet in "Conventions") and T001 applies them, so the override is declared and bounded in words. Gaps:

- Only T003's test reads migration 0002. The ADR also opens the door for later data migrations ("a later migration that needs rows moved uses `db:generate:custom` with the same limits") and nothing checks them. A generated migration legitimately contains `INSERT INTO __new_… SELECT` (the rebuild of T005), so a test cannot tell a hand-written statement by its text alone.
- "Never edited once committed" has no check. Drizzle's migrator applies a migration only if its journal time is later than the last applied one, so editing an applied migration silently does nothing on the devices that already ran it.

Fix, proportional (constitution 10, principle 6): mark each data migration with a first-line comment and a test that every file with the marker holds only `INSERT` and `UPDATE` (and the marker is only in files made by `--custom`, which the journal tag shows), plus a test that freezes the SHA-256 of every committed migration file, updated only by adding a line for a new file. Both fit in T003. Or Fernando accepts the ADR with the one test of 0002 and records the rest as pending.

### P-07 · Fixtures and helpers that change meaning between T002 and T005

- `migrateTestDatabase(db)` is exported and runs the migrator on a database that already has foreign keys on. T002 changes `createTestDatabase`, but an upgrade test that builds the old database and calls `migrateTestDatabase` would run with foreign keys on and lose the call-ups, which is the negative control, not the test. Make `migrateTestDatabase` itself set `OFF` and restore the state it found, and keep the negative control as a separate, named helper.
- The guard test of T002 (today's `readTeamShare` gives the frozen codes on a database at the first schema) is true until T004, when `listPlayers` joins `memberships`: a database at migration 0000 has no such table. From T004 the guard must upgrade first. Name it in T004.
- The upgrade tests should call `openAppDatabase` (with the expo-sqlite double over a file database seeded with `pre-004-database.ts`), not only a test helper, so that moving the pragmas back in `database.ts` fails an upgrade test and not only the statement-order test.

### P-08 · Files not listed

- T020 changes `src/app/teams/[teamId]/edit.tsx` in its "Layer and files" but the plan's D2 "Files" does not list it. The D2 list also lacks `src/data/team-repository.ts` (T013, `countTeamMatches`) and `src/ui/player-form.tsx` (T019, if needed). `src/app/teams/[teamId]/edit.tsx` is also needed in T013 (P-02).
- `SymbolView` is today imported only in `src/app/teams/[teamId]/index.tsx`; T016 uses it in `src/ui/`. No rule forbids it (the layers table and `eslint.config.js` say nothing about `expo-symbols`), but the Implementer should confirm it in T016.

### P-09 · Why there is no `foreign_key_check` at run time

The plan runs `PRAGMA foreign_key_check` in every upgrade test and on every fixture, and none in the app, "because an app that refused to open on a violation would leave the coach with nothing (principle 6)". That reason is weak: a check after `migrate` runs after `COMMIT`, so it could not roll anything back, only tell. SQLite's own procedure (quoted in ADR-011 decision 3 as the model) runs the check before the commit. Drizzle's migrator does not allow that and a hand-written check in a migration would break the rule "only `INSERT` and `UPDATE`". So the choice is right, but the plan and ADR should say the true reason, and say that Fernando's real data is checked only by his own eyes in T007 (row counts and grids as before). The cheap complement is already in the plan (the same upgrade on simulator and emulator, T006). No change of design needed; write the reason.

### P-10 · A failed extra read breaks the team screen

T012: `openTeam` reads every team's players for `alsoIn` and `canAddFromAnotherTeam`, and "a failing read gives the `notFound` of today". The team screen then disappears because an optional button could not be computed. Better: the team still opens and the two values take their empty values (no button, no «También en»). The player's own team read is unchanged. A change to T012's "Done when" and to a scenario.

### P-11 · Task size

T011 already admits it may not fit three hours. T004 (five repositories and state, fixtures of `tests/support/` with a full Stryker run) and T005 (schema, migration, `deleteTeam`, the upgrade tests, the fast-check property with its generator, the negative control, the halfway failure, the ID test) look over three hours too. The Planner should split them before phase 5, with the split recorded in "Deviations": for T005, the contraction and its upgrade tests first, then `deleteTeam` and its tests are not separable (the cascade from `players.team_id` disappears with the column), so split the property test and the failure/start-up tests into their own task instead.

### P-12 · Coverage details

- E-122 (the two separate Juan 7 listed as two players in «Infantil B») is cited only by D1 tasks. The D2 half is E-117's domain check, but E-122 is not named in T009 or T011.
- RF-136 "players deactivated in this team are not listed, because they are already in it": T009's "Done when" says "a player already in the team is never listed (E-102)" and the property says "never holds a player of the team"; a scenario for a player deactivated in this team should be named in phase 5.

### P-13 · ADR-004's counter

The edit was not made (checked: `ADR-004` still ends at "after spec 003 … RF-131 and E-101"). It is planned in T001 with the text "after spec 004 the highest are RF-147, E-127 and D145, so the next spec starts at RF-148 and E-128", which is right: the highest RF in `specs/` after this spec is RF-147, E-127, D145 (the first D of the next spec is D146; ADR-004 has never stated the first D, the Specifier derives it from the highest D). The edit changes an Accepted ADR, as earlier counters did "approved by Fernando with the approval of spec N". It is not among the seven questions; say in the approval commit's text that his answer covers it.

### P-14 · Prettier sentence

`docs/architecture.md`, "Conventions": ".prettierignore only leaves out the migrations that drizzle-kit generates in `src/data/migrations/`". The data migration lives in the same folder. T001 already edits that section (the "Migrations" bullet): add the words to this sentence in the same bullet.

### P-15 · Wording

E-101 says "He is active in all three (proposal, D135)". D135 was answered (option A). Replace with "(D135)". Same family: RF-136 and others cite "D134 a" as a label.

## Checks done

### Every RF and E has a task, every task points to IDs that exist

- RF-131: T003, T004, T011. RF-132: T004, T011. RF-133: T004, T011. RF-134: T011. RF-135: T009, T012, T018. RF-136: T009, T015, T016, T017. RF-137: T009, T011, T014. RF-138: T011, T014, T015, T017. RF-139: T012, T018. RF-140: T004, T018. RF-141: T005, T019. RF-142: T005, T010, T013, T020. RF-143: T010, T013, T020. RF-144: T010, T012, T019. RF-145: T002, T003, T005, T006, T007. RF-146: T002, T004, T005, T007, T023. RF-147: T004, T011. All 17 covered.
- E-101–E-127: every one appears in at least one task (E-122: D1 only, see P-12). Each "Done when" is a condition that can fail (a state, a count, a text, a call count), and T002/T005 have a negative control that shows the danger.
- The IDs that tasks cite exist in the spec; no task cites an ID of another spec as its own. The tasks of D1 cite RF-145/146 and E-122/123/124 only for data.
- Order: T002 (foreign keys, fixtures) → T003 (expand) → T004 (migrate) → T005 (contract) is workable and each commit leaves the app working; D2: T009–T010 domain → T011 data → T012–T015 state → T016 list → T017 route → T018 button → T019–T020, in dependency order. The one broken link is P-02.

### The migration plan

- Safe in the main points, checked against the code: `database.ts` runs `PRAGMA foreign_keys = ON` before `migrate` today, so the danger is real; the plan's order (`OFF`, `migrate`, `ON`) re-enables foreign keys on every path that opens the database, and on a throw the connection is closed (`closeSync`, as today) and «Reintentar» opens a new one (`useNewConnection: true`), so a connection never keeps foreign keys off. The pragma is per connection, so a crash during the migration leaves nothing to undo.
- The three migrations run in the migrator's single transaction (to be confirmed in T002 against the installed `drizzle-orm`), so a failure leaves the old database and the journal as they were (T005 tests it).
- 0002 copies `team_id`, `id` and `is_active` of every player into `memberships`; the primary key `(team_id, player_id)` cannot be violated by a row copied from a table with a unique `id`, and both foreign keys point to rows that exist; nothing can be lost there. 0003's rebuild copies `id`, `name` and `number`, so `call_up_entries.player_id` still matches (call-up entries and marks are the data of principal risk; T005 compares every row of them against the fixtures and runs `foreign_key_check`). The two cascade traps (`DROP TABLE players` with foreign keys on; the pragma inside a transaction) are proved by a toy-schema test in T002 before any real migration exists.
- IDs: the rebuild may let a new player reuse the ID of a player deleted long ago (the sequence restarts at the largest ID still there). Checked: nothing can point to such an ID (its call-up entries went with its team), and nothing persists an ID outside the database. Harmless, as the plan says.
- Remaining gaps are P-01 (order of the real-data install), P-06, P-07 and P-09.

### Team deletion keeps shared players

`deleteTeam` reads the team's player IDs, deletes the team (matches, call-up entries, marks and memberships go by cascade) and deletes those players with no membership left, in one transaction. A shared player keeps their row, name, number, other memberships and call-up entries in the other teams' matches, because those entries belong to matches of teams that stay; the entries in the deleted team's matches go with those matches. The tests in T005 (E-118, E-119) and T013 cover it; the "no player left without a membership" invariant has a test. The domain `teamDeletion` and the data function use the same definition, and T013 checks it on random data. No gap, except that the cascade from `players.team_id` disappears only with T005, so the data function and the contraction cannot be split (P-11).

### RF-146, the QR code of an unchanged team

Checked against the code: `readTeamShare` maps `listPlayers(db, teamId)` to `[name, number, isActive]` with no sorting, and `listPlayers` orders by `players.id`; spec 003's plan says "the players go in the order given (the database order); the receiving device sorts them as RF-016". So the order of a code is by player ID and was never written in spec 003. The plan keeps `ORDER BY players.id` over the join, which keeps the text of an unchanged team byte for byte. Sorting as RF-016 would change the code of a team whose players were not created in number order, as the plan says. `createTeamWithPlayers` must keep inserting in the code's order so IDs follow it (T012 S9 of spec 003); T004 does it one player at a time. The frozen codes are literals written in T002 and compared after the upgrade (T005). The plan writes the order into the glossary only through the table's phrase "by player ID"; T001 does not state it as a rule, and spec 003's RF-114 is unchanged. Suggest one sentence in the "Changes to spec 003" of the spec so the order is written somewhere a Test designer reads (RF-146: "players in the order of their IDs, as today").

### The deliveries, and the tests of closed specs

- The split (D1 data with nothing visible, D2 the feature) follows ADR-004: a documentation-only PR `004-players-in-several-teams-spec` first, branches `-d1` and `-d2`, phases 5 to 9 for each delivery's tasks, the Planner reviews D2's part with D1's lessons and Fernando approves again, the spec "In progress" from T001 to the closing task. D1 really changes nothing the coach sees: `listPlayers` keeps its shape, the UI texts do not change, deleting a team deletes the same players while nobody is shared.
- Rule 7 and the "old tests are kept" rule: the plan declares which tests change and why. The deletion text test (question 3) and the schema tests are real changes; see P-04 and P-05. No assertion is weakened by design, and Codex reviews them.

### ADR-011, the constitution, the architecture, `AGENTS.md`

- No principle of the constitution changes. The ADR changes the glossary (three rows, five new), adds a convention and a command row, and one item to `docs/security.md`; all of it is in T001, with no code before it (rule 9 of `tasks.md`). `AGENTS.md` rule 11 is met only if the ADR is Accepted first: the approval commit does it (the plan, "Deliveries").
- The sentence of `AGENTS.md` it overrides ("Migrations are never written or edited by hand") is quoted and replaced in the ADR; P-14 is the one other text that should change.
- No new dependency (`expo-symbols` is already in the app). No new permission, no network, no new data store.
- The change level, Large, is right: a new feature that changes the data model and `src/domain/`.
- No open `[DOUBT]` in the spec; D130–D145 answered and recorded. The only open point is the plan's seven questions, which are for the developer.

### The "before" explanation

Complete (what, how, why, to learn, to check, pending) and true against the design: the 24 tasks and the two deliveries match `tasks.md`, the three migrations and the foreign key facts match ADR-011 and the code, "nothing visible changes in D1" holds, and it says that an older build cannot open the migrated database. Its SQLite statements are facts the planner could not read in the documentation; the plan says so under "What the sources say" and T002 proves them, which is enough. One addition: the "To check it" for D1 should say that Fernando must not install an older build afterwards (it is in the ADR and the risks, not in this list).

## Things the plan decides that the spec does not say (rule 6)

- The order of a team's code (by player ID): it is what the app does today; see the RF-146 check.
- The two decisions of question 7 (a failed read of the choice shows `notFound`; the failed-save message stays until the next press). Both come from existing screens and are asked.
- The empty team's message (question 3, P-05).

## New questions for the developer

1. **Order of T007 and the review (P-01).** Do you want the Codex and Security review of D1 to come before the install on your iPhone? Recommended: yes.
2. **Question 4 of the plan (copy of the data).** With the review first, is option B (no copy) still your choice? Option A puts the children's names on your Mac for the length of the test.
3. **Question 3 (the empty team's message).** New text («sus 0 partidos») or today's for a team with no players? It decides T020 and one more example (P-05).
4. **Does your approval cover the edit of ADR-004's counter (P-13)?**

## Verdict

No blocking finding. Not ready for approval yet: the important findings P-01 to P-08 are fixes to `plan.md`, `tasks.md` and the spec's examples (P-03, P-05 through the Clarifier and Specifier) and need Fernando's answers to questions 1–3 above. After them, a short re-check of the changed lines is enough. Approval is not recorded here.

## Second pass (phase 4)

Second pass on 2026-12-26, by the reviewer subagent with a clean context, after the Planner fixed `plan.md`, `tasks.md`, ADR-011 and parts of `spec.md` ("Response to the phase 4 analysis"). The commit was not recorded (no shell). Inputs: the five documents above in their new form (tasks T001–T033), this file's first pass, and the code the new claims rest on: `src/data/database.ts`, `player-repository.ts`, `schema.ts`, `src/ui/team-delete-actions.tsx`, `src/app/teams/[teamId]/edit.tsx` (by grep), `tests/data/expo-sqlite-double.ts`, `tests/data/database-fixtures.ts`, `tests/data/migrations-files.test.ts`, `tests/scripts/bundle-migrations.test.ts`, `src/data/team-repository.delete.test.ts`, `src/data/player-repository.active.test.ts`, `tests/app/edit-team.delete.test.tsx`, `ADR-004`, `docs/architecture.md`, `app.json`, and every raw write and every caller of the data functions that change signature, found by search. `node_modules` is not installed in this checkout, so drizzle-kit and drizzle-orm were not read (see "The two open points").

No blocking finding. All fifteen first-pass findings are resolved. Two important findings are new and small (tests of closed specs that are still not named, and the rule for T018); the rest are minor. They are wording fixes to `tasks.md`, not changes of design.

### First-pass findings

| #    | Result                         | Where it was fixed, and what was checked                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ---- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P-01 | Resolved                       | D1 is T011 (simulator and emulator) → T012 (`FORCE_MUTATION=1`, Codex, Security) → T013 (iPhone, "starts only after T012 has no open blocking finding", rule 13) → T014. D2 repeats it (T031 → T032 → T033). Question 4 stays option B (no copy), the plan says so in "Pending" and in the constitution check. See N-04 for a gap in the loop.                                                                                                                                                                                                          |
| P-02 | Resolved                       | T020 now changes `teamContents`, `countTeamMatches`, the type in `squad-store.ts` and `TeamDeleteActions` (`readContents` returns `TeamDeletion \| null`, today's text). `edit.tsx` only passes `store.getState().teamContents(id)` (read: line 58), so it compiles unchanged. The same check was redone for every task, see "Every commit passes `typecheck`".                                                                                                                                                                                         |
| P-03 | Resolved                       | E-110 reads «Cadete B» with Juan 7 and Eva 10; T015 copies it. «Alevín A» Luis 00, Juan 7, Bea 12 also follows RF-016 (00 is numeric 0).                                                                                                                                                                                                                                                                                                                                                                                                                |
| P-04 | Resolved, with gaps (N-01)     | T002 names the pragma-order test and replaces it by four order checks; T003 the three `appliedMigrations()` files and the two bundle fixtures; T006 the five-table lists and the `migration-sql` rows; T009 `schema.cascades`, `migration-sql`, the two raw-insert tests, `failPlayerUpdates`, `team-repository.delete`. Four more tests are still not named (N-01).                                                                                                                                                                                    |
| P-05 | Resolved                       | Fernando chose the new text (question 3). It is in RF-143, in E-121 (the team «Vacío», with and without a match), in "Changes to spec 001" (RF-015) and in T027's "Done when" with the exact texts; T027 names the two rows of `tests/app/edit-team.delete.test.tsx` (lines 162–163, checked: they exist as `[0, 0, …]` and `[0, 1, …]`).                                                                                                                                                                                                               |
| P-06 | Resolved                       | T004: the frozen list (tag, time, SHA-256) and the data-migration test, each with negative controls on scratch copies; ADR-011 decision 2 describes both, and the order is consistent (T004 before the first new migration, `db:generate:custom` added in T006). Minor point in N-03.                                                                                                                                                                                                                                                                   |
| P-07 | Resolved                       | `migrateTestDatabase` restores the state it found and `migrateWithForeignKeysOn` is the separate, named negative control (T002; it stays in `test-database.ts`, the one `tests/support/` file allowed to load `better-sqlite3`, which `tests/data/test-database.test.ts` checks). The T005 guard upgrades before it reads, so T008's join does not break it. Upgrade tests run through `openAppDatabase` with the double, two launches (the double keeps its files across launches on `globalThis`, checked).                                           |
| P-08 | Resolved                       | D1 and D2 "Files" lists now hold `edit.tsx` (read, unchanged), `team-repository.ts`, `player-form.tsx`, every fixture and test file. Checked against a search of every `insert(players)`, `INSERT INTO players`, `UPDATE players SET is_active`, `updatePlayer(`, `setPlayerActive(` and `countTeamContents` in `src/` and `tests/`: the raw inserts (`database.test.ts:90`, `test-database.test.ts:60`, `edit-team-delete.ts:207`, `schema-fixtures.ts:75`), the three raw deactivations and the callers of the two changed signatures are all listed. |
| P-09 | Resolved                       | The real reason (the check would run after the migrator's `COMMIT`, and a check inside a migration would break the data-migration rule) is in "Data" and in ADR-011 decision 3; Fernando's data is checked by his eyes in T013 after T011. Correct against SQLite's procedure.                                                                                                                                                                                                                                                                          |
| P-10 | Resolved                       | T019 and "State": a failing extra read leaves the team open, `alsoIn` empty, no button; the next focus that reads well fills them.                                                                                                                                                                                                                                                                                                                                                                                                                      |
| P-11 | Resolved, one task still heavy | T004 and T005 are split into six tasks (T007–T010 and T002/T005). T009 (schema, migration 0003, `deleteTeam`, six named test changes, new tests) and T002 are still large; T009 cannot be split further because the cascade from `players.team_id` disappears with the column (the plan says so). Minor, see N-06.                                                                                                                                                                                                                                      |
| P-12 | Resolved                       | E-122 is in T015's header and "Done when" (two separate Juan 7 in the choice of «Infantil B»); the player deactivated in this team is in T015's "Done when" and property.                                                                                                                                                                                                                                                                                                                                                                               |
| P-13 | Resolved                       | Counters in T001 are right (highest in `specs/`: RF-147, E-127, D145; no RF-148, E-128 or D146 exists), in the form of ADR-004's earlier counters; Fernando's approval covers them and the approval commit says so ("Deliveries", "Pending" 9).                                                                                                                                                                                                                                                                                                         |
| P-14 | Resolved                       | ADR-011 decision 3 has the new Prettier sentence and T001 applies it; the old sentence is at `docs/architecture.md` line 102 as the ADR quotes it.                                                                                                                                                                                                                                                                                                                                                                                                      |
| P-15 | Resolved                       | E-101 cites "(D135)". The "D134 a/b" labels stay: they name a part of an answered doubt, as the Planner says.                                                                                                                                                                                                                                                                                                                                                                                                                                           |

### New findings

| #    | Finding                                                                                                                                                                                  | Severity  | Status |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------ |
| N-01 | Four tests of spec 001 that change are still not named: one in T008 and three in T020 (`team-repository.delete.test.ts`), and what `rowsOfTeam().players` carries after T008 is not said | Important | Open   |
| N-02 | T018 asks the Test designer to break production code temporarily, which the role forbids, and the exception to "tests before code" lives only inside T018                                | Important | Open   |
| N-03 | T004's fallback (the snapshot is not as expected) changes a mechanism that ADR-011 states, and is handled as a "Deviation" only; a migration with no predecessor is not mentioned        | Minor     | Open   |
| N-04 | If T012 leads to a fix in data code or migrations, T011 (Maestro) and the build for T013 are not said to run again; same for T029, T031 and T032                                         | Minor     | Open   |
| N-05 | Test titles that say "five tables" will lie from T006 while rule 4 says a changed test keeps its name                                                                                    | Minor     | Open   |
| N-06 | T009 and T002 are the heaviest tasks of D1 and may pass three hours                                                                                                                      | Minor     | Open   |
| N-07 | The spec does not say what the choice screen shows when its team no longer exists (T022 and T024 say `notFound`, by analogy with the other routes)                                       | Minor     | Open   |
| N-08 | Fernando's «Acepto todas» is the source of questions 3, 4 and 7; phase 4's own question 2 («no copy, with the review first») was never asked by itself                                   | Minor     | Open   |

#### N-01 · Tests of closed specs, still unnamed

Found by reading the tests, rule 4 of `tasks.md` ("a test of specs 001–003 that has to change is named in its task"):

- **T008.** `rowsOfTeam` gains a `memberships` field. `src/data/team-repository.delete.test.ts`, "RF-015 RF-021: deleting a team removes it, its players, matches, call-up entries and marks" (line 94), compares `rowsOfTeam(db, first.teamId)` with a literal `{ team, players, matches, entries, marks }`: it needs `memberships: []` in the same commit, and the task does not name it. T008 also says `rowsOfTeam` "takes the team's players through its memberships" but not what each row of `players` holds. Tests such as `player-repository.active.test.ts` lines 84 and 91 read `rowsOfTeam(...).players[0]` for `isActive`, and `update.test.ts` reads name and number, so each row must keep `id`, `teamId`, `name`, `number` and `isActive` (from the join) for those assertions to stay unchanged through T009. Say so.
- **T020.** The task replaces `countTeamContents` by `countTeamMatches` and names "the six tests of counting what a team holds". `countTeamContents` is also called in three other tests of the same file: "after deleting a team it counts 0 and 0, and deleting both teams empties the five tables" (line 177), "a team created after a deletion works and holds none of the old data" (line 194) and the failing-delete `it.each` (line 232). With the function gone, those lines do not compile and the commit fails `typecheck`. Name them, with the replacement: `countTeamMatches` for the matches and the team's rows of `listAllTeamPlayers` for the players, same numbers. (T009 already touches the first one for `membershipCount`; the same commit rule applies.)

#### N-02 · T018 and the role of the Test designer

See "The two open points", (b) below. The change needed is in the text: say who applies the fault and move the exception into the rules of `tasks.md`.

#### N-03 · T004's fallback

See (a) below. Add: if the fallback is used, ADR-011 decision 2 (which says "a migration is a data migration when its snapshot has the same tables as the one before it") is amended in the same deviation, with Fernando's approval, and the negative control "a generated migration that carries the marker" is dropped or replaced, since without snapshots it cannot be told apart. Also say that the first migration, with no predecessor, is never a data migration.

#### N-04 · A fix after T011 or after T012

T011 runs before the review. A blocking finding that changes data code or a migration after it makes the Maestro output stale, and the iPhone build of T013 must be of the reviewed commit. Add to rule 13: "a fix that touches `src/data/` or a migration repeats T011, and T013 installs a build of the commit that passed T012" (and the same for T029, T031 and T032).

#### N-05 · Titles that count tables

`tests/data/migrations-files.test.ts` ("schema.ts exports exactly the five tables of the plan"), the first test of `tests/data/migration-sql.test.ts` ("creates exactly the five tables"), and the constant `FIVE_TABLES` say "five". From T006 the assertion is six. Rule 4 says a changed test "keeps its name and IDs". Allow the number in the title to change with the assertion (IDs unchanged), and record it in the commit body. `src/data/schema.ts` also has the comment "The five tables of the plan".

#### N-06 · Size

T009 cannot be split (the cascade goes with the column), so if it passes three hours, split off what can move: the upgrade tests already exist from T006, so the two `deleteTeam` test files (`team-repository.shared.test.ts` and the failing-delete changes) could follow in a task of their own only if `deleteTeam` and the schema stay in T009. The Implementer should flag it before starting, as T011 of the first draft did. T002 mixes the app change, a helper, the toy-schema proof, the rewrite of one test and a full Stryker run; same advice.

#### N-07 · A team that does not exist

RF-138 covers "the players of the other teams cannot be read". T022 and T024 add "or an unknown team" with `notFound`, which is what every other route does and is not new behaviour, but the spec should carry it so a test can cite it: add "or the team no longer exists" to RF-138's sentence (a wording change, no decision).

#### N-08 · Where Fernando's answers are recorded

The spec's new Clarifications row says «Acepto todas» was the recommended option of each of the plan's seven questions and spells out questions 3 and 7. That is consistent with the first pass (question 3 asked "new text or today's", question 7 listed the two decisions, and the plan recommended the new text and the two behaviours it wrote). I could not see Fernando's chat, only the record. The plan puts question 4 (no copy) as option B "with the review first", an answer that was given to the plan's question before phase 4 asked it again. The orchestrator should repeat it in the approval request in one line: "no copy of the data; the review of D1 before your iPhone".

### Every commit passes `typecheck` and rule 7, redone

- T002–T005 change no production type. T006 adds a table (nothing reads it). T007 changes `addPlayer`'s `values` type to an explicit one and its callers are in the same commit. T008: the callers of `updatePlayer` and `setPlayerActive` found by search are `squad-player-actions.ts`, `player-repository.active.test.ts`, `player-repository.update.test.ts`, `team-import-repository.test.ts:224` and `tests/support/team-share-fixtures.ts:29`; all are listed. The state and the screens call the store, not the data function, so they do not change. T009: `NewPlayerValues` keeps `teamId`, `PlayerRecord` is an interface, and the only readers of `players.teamId` and `players.isActive` in `src/` (`player-repository.ts`, `team-repository.ts`) are rewritten in T008 and T020; nothing else in `src/` names them. T019 and T021 add fields to the squad store: no test compares the whole state of that store (`toMatchObject` is used), so nothing breaks (a sample search, not exhaustive). T020: see N-01.
- Rule 7 ("nobody deletes or weakens tests"): every change of a closed spec's test is a consequence of an approved decision (ADR-011, RF-143), keeps IDs, and is replaced by an equal or stronger assertion. The one that is not an assertion-for-assertion replacement, "foreign keys are on before the first `CREATE`" (T002), is inverted by design and the four order checks are stronger. The `appliedMigrations()` literals of T003 become the journal's length, which is weaker alone but pinned by the frozen list (T004), as T003 says.

### Coverage after the renumbering

Recomputed from the checkbox lines of `tasks.md`: every RF-131–RF-147 and every E-101–E-127 is cited by at least one task (RF-134: T018; RF-141: T009, T026; RF-146: T005, T008, T010, T013, T032; E-119: T009, T020; E-124: T007, T018; E-125: T026; E-127: T016, T019, T026). No task cites an ID that the spec does not define. The "old → new" table matches the task headings, and the "How" list in "Explanation before running" matches them one by one. The D1 ADR references (T002, T003, T004, T006, T010) point to the right tasks. The counters of ADR-004, the version (`app.json` is 1.1.0) and the Prettier sentence match the files.

### The spec sentences nobody had reviewed

- **Clarifications row, questions 3 and 7.** It records the answer, quotes what the plan asked, and adds nothing: question 3 is the new text for a team with no player to delete; question 7 is the two behaviours (a failed read of the choice is `notFound.message`, the failed-save message stays until the next «Añadir»). OK (N-08 for the source).
- **RF-143 and E-121.** They follow Fernando's answer. The singular «su partido» for one match is RF-015's existing plural rule (the test rows `[0, 1, …, "su partido"]` exist), so it is not new behaviour. E-121 now holds two situations in one row; correct but long. "Changes to spec 001" says the text of a team with no players changes, which closes P-05. No new behaviour.
- **RF-138.** The two decisions are there, with the note "question 7 of the plan". Only N-07 (the unknown team).
- **RF-114 sentence in "Changes to spec 003".** "The players go in the order of their IDs, as they always have, so the code of an unchanged team is the same text." True of the code (`listPlayers` orders by `players.id` and `readTeamShare` does not sort; spec 003 RF-114 is silent on order, checked), and it is the reading of RF-146 that makes "the same code as before" testable. It adds no behaviour, but it is the one sentence that fixes the order for the Test designer, so Fernando's approval of the spec confirms it; the approval request should list it.

### The two open points

**(a) `drizzle-kit generate --custom` and the snapshot (T004).** The assumption is right as far as I remember drizzle-kit's source: for `--custom` it writes an empty `.sql` with a one-line header comment, a journal entry, and a snapshot that is the previous snapshot with new `id` and `prevId` ("that's for custom migrations, when we need new IDs, but old snapshot", `migrationPreparator`). If so, the chain of `prevId` stays valid for `drizzle-kit check`, the snapshot of 0002 equals that of 0001, and the next `generate` (T009) diffs the final schema against it as the plan expects. Two consequences are worth writing down: the custom snapshot copies the previous one even if `schema.ts` has unmigrated edits, so `db:generate:custom` must run with a clean schema (true in T006, where 0001 is generated first); and the first migration has no predecessor. I could not read the installed version (`node_modules` is absent here), so the plan is right to make T004 confirm it on a scratch copy before writing the test and to record what was seen in the commit body. The fallback is acceptable only with the addition of N-03: the ADR states the mechanism, so a deviation alone is not enough.

**(b) T018's tests may pass at their first run.** Acceptable, with changes to the text. AGENTS.md's cycle asks for tests that fail "for the right reason" first, and the role says the task's tests are red and forbids tests that always pass. Here the behaviour already exists (D1 per-team data, T017's `addMemberships`) and the tests are the state-level proof of RF-131–RF-134 that no earlier task states at that level; there is no code left to write that would turn them from red to green, so inventing a red state would be artificial. Proving that each test can fail, with a fault in the production line it depends on, is the usual way to check characterisation tests and meets the intent. Conditions: (1) the exception is a numbered rule of `tasks.md` and one sentence of the approval request, not only text inside T018, so Fernando approves it knowingly; (2) the Test designer must not write or edit production code (role "Forbidden"), so the fault is applied by the Implementer on the Test designer's request, in the working copy, or by a spy inside a scratch copy of the test; it is reverted before the commit, and the commit holds tests only; (3) the commit body names, per test, the fault, the red output and that it was reverted, and a test that stays green with the fault is rewritten or removed; (4) "a test that fails for real is fixed in this task, in the state file it points to" stays, but then it is a bug in D1 and goes through T012's review as a finding.

### Verdict (second pass)

No blocking finding. The spec and the plan are ready for Fernando's approval once the Planner makes the two important edits, both in `tasks.md` and small: N-01 (name the four tests and the shape of `rowsOfTeam().players`) and N-02 (the T018 rule). The minor findings N-03 to N-08 are one-line additions; none changes the design, and Fernando can accept them as pending. A third review of the changed lines is not needed beyond the orchestrator reading them. The approval request should say in one line each: no copy of the data and the review before the iPhone (N-08), the T018 exception (N-02), the RF-114 sentence about the order of a code, and that the approval covers ADR-004's counters. Approval is not recorded here.

## Verification · D1 (T012, scenario S1)

`FORCE_MUTATION=1 scripts/verify.sh` on 2026-12-27, commit `29e8a2f` (D1 with `origin/main` `72eab77` merged), cloud session with `NODE_USE_ENV_PROXY=1`: **green, exit 0**. `src/domain/` is the same as on `main`, and the mutation score is 96.02 with 27 survivors.

The Security audit and this run were made before the Maestro flows of T011, at Fernando's request to review the new code first. The Codex review and the Maestro output are still pending, so T012 stays open.

The output of the run, without the colour codes, the Node proxy warnings, the progress lines, the list of tests and the detail of each mutant, and the list of approved OSV exceptions:

```text
▶ Route types
Using src/app as the root directory for Expo Router.
Generating: tsconfig.json

▶ Types

▶ Lint

▶ Format
Checking formatting...
All matched files use Prettier code style!

▶ Focused or skipped tests

▶ Tracked files under .claude/worktrees

▶ Tests and coverage

=============================== Coverage summary ===============================
Statements   : 99% ( 2491/2516 )
Branches     : 96.46% ( 1199/1243 )
Functions    : 98.86% ( 786/795 )
Lines        : 99.24% ( 2231/2248 )
================================================================================

Test Suites: 587 passed, 587 total
Tests:       7674 passed, 7674 total
Snapshots:   0 total
Time:        457.461 s
Ran all test suites.

▶ Traceability
Traceability OK (6 specs checked).

▶ Database schema and migrations
No config path provided, using default 'drizzle.config.ts'
Reading config file '/home/user/planificador-periodos/drizzle.config.ts'
Everything's fine 🐶🔥

▶ Expo Doctor
Running 20 checks on your project...
20/20 checks passed. No issues detected!

▶ Mutation testing
04:46:20 (30754) INFO ProjectReader Found 32 of 1339 file(s) to be mutated.
04:46:20 (30754) INFO Instrumenter Instrumented 32 source file(s) with 1082 mutant(s)
04:46:22 (30754) INFO ConcurrencyTokenProvider Creating 2 checker process(es) and 2 test runner process(es).
04:46:35 (30754) INFO BroadcastReporter Detected that current console does not support the "progress" reporter, downgrading to "progress-append-only" reporter
04:46:36 (30754) INFO DryRunExecutor Starting initial test run (jest test runner with "perTest" coverage analysis). This may take a while.
04:46:56 (30754) INFO DryRunExecutor Initial test run succeeded. Ran 1836 tests in 20 seconds (net 9273 ms, overhead 10677 ms).

[… list of tests and detail of each mutant left out …]

Ran 62.69 tests per mutant on average.
-------------------------|------------------|----------|-----------|------------|----------|----------|
                         | % Mutation score |          |           |            |          |          |
File                     |  total | covered | # killed | # timeout | # survived | # no cov | # errors |
-------------------------|--------|---------|----------|-----------|------------|----------|----------|
All files                |  96.02 |   96.02 |      624 |        27 |         27 |        0 |      404 |
 bounded-flow.ts         |  86.57 |   86.57 |       45 |        13 |          9 |        0 |       25 |
 call-up-range.ts        | 100.00 |  100.00 |        9 |         0 |          0 |        0 |        2 |
 call-up.ts              | 100.00 |  100.00 |       31 |         0 |          0 |        0 |       13 |
 cell-menu.ts            | 100.00 |  100.00 |       24 |         1 |          0 |        0 |       22 |
 clear-grid.ts           | 100.00 |  100.00 |        7 |         0 |          0 |        0 |        5 |
 column.ts               |  94.74 |   94.74 |       17 |         1 |          1 |        0 |       16 |
 counter.ts              | 100.00 |  100.00 |       17 |         0 |          0 |        0 |        7 |
 duplicate-numbers.ts    | 100.00 |  100.00 |       11 |         0 |          0 |        0 |        4 |
 format-change.ts        | 100.00 |  100.00 |        6 |         0 |          0 |        0 |        3 |
 format.ts               | 100.00 |  100.00 |        1 |         0 |          0 |        0 |        8 |
 grid.ts                 | 100.00 |  100.00 |       21 |         1 |          0 |        0 |       12 |
 imported-team-name.ts   | 100.00 |  100.00 |       23 |         7 |          0 |        0 |       10 |
 legend.ts               | 100.00 |  100.00 |       12 |         0 |          0 |        0 |        8 |
 marking.ts              |  89.80 |   89.80 |       44 |         0 |          5 |        0 |       39 |
 match-date.ts           | 100.00 |  100.00 |        5 |         0 |          0 |        0 |        5 |
 match-input.ts          | 100.00 |  100.00 |       40 |         0 |          0 |        0 |       20 |
 match-order.ts          | 100.00 |  100.00 |       14 |         0 |          0 |        0 |       10 |
 overtime.ts             |  94.44 |   94.44 |       17 |         0 |          1 |        0 |       11 |
 period-warnings.ts      | 100.00 |  100.00 |        6 |         0 |          0 |        0 |        3 |
 player-order.ts         |  92.86 |   92.86 |       13 |         0 |          1 |        0 |        3 |
 qr-capacity.ts          | 100.00 |  100.00 |        3 |         1 |          0 |        0 |        1 |
 rule-feasibility.ts     |  92.86 |   92.86 |       26 |         0 |          2 |        0 |       11 |
 rule-window.ts          | 100.00 |  100.00 |       35 |         0 |          0 |        0 |       14 |
 squad-validation.ts     | 100.00 |  100.00 |       30 |         0 |          0 |        0 |       17 |
 team-code-decode.ts     | 100.00 |  100.00 |       41 |         0 |          0 |        0 |       15 |
 team-code-validation.ts | 100.00 |  100.00 |       51 |         0 |          0 |        0 |       66 |
 team-code.ts            | 100.00 |  100.00 |        8 |         0 |          0 |        0 |        5 |
 team-order.ts           |    n/a |     n/a |        0 |         0 |          0 |        0 |        2 |
 text-bytes.ts           | 100.00 |  100.00 |        5 |         1 |          0 |        0 |        5 |
 undo.ts                 |  88.73 |   88.73 |       61 |         2 |          8 |        0 |       37 |
 warnings.ts             | 100.00 |  100.00 |        1 |         0 |          0 |        0 |        5 |
-------------------------|--------|---------|----------|-----------|------------|----------|----------|
05:05:16 (30754) INFO MutationTestReportHelper Final mutation score of 96.02 is greater than or equal to break threshold 80
05:05:16 (30754) INFO HtmlReporter Your report can be found at: file:///home/user/planificador-periodos/reports/mutation/index.html
05:05:16 (30754) INFO MutationTestExecutor Done in 18 minutes and 56 seconds.

▶ Dependencies
npm audit: no unapproved high or critical advisories.
Starting filesystem walk for root: /
Scanned /home/user/planificador-periodos/package-lock.json file and found 1295 packages
End status: 0 dirs visited, 1 inodes visited, 1 Extract calls, 455.33757ms elapsed, 455.337719ms wall time
Loaded filter from: /home/user/planificador-periodos/osv-scanner.toml
Filtered 21 vulnerabilities from output

No issues found

▶ Secrets
5:05AM INF 387 commits scanned.
5:05AM INF scanned ~32491220 bytes (32.49 MB) in 1.23s
5:05AM INF no leaks found

▶ Static analysis

✔ All checks passed
```

## Security · D1 (T012, phase 8, scenarios S4 and S5)

Security audit, 2026-12-27, of commit `29e8a2f` on `claude/adoring-volta-h6xzoq` against `origin/main` (`72eab77`). The local `main` is 141 commits behind `origin/main` (SEC-004-01), so every "against `main`" below means against `origin/main`.

**Verdict: no blocking and no important finding.** One minor finding, about the base of the review, not about the code.

### D1 items of `plan.md`, "Security" (S4)

| Item                                                                                                                                                                                                                              | Result                                                    | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every row of `teams`, `players` (name and number), `matches`, `call_up_entries` and `marks` of a real-shaped database is the same after the upgrade, `PRAGMA foreign_key_check` is empty, and foreign keys are on in the open app | Pass, on SQLite through `better-sqlite3`; not on a device | `migration-memberships*.test.ts` pass, on the test database and through `openAppDatabase` with two launches, with random data, a failure halfway and the negative control. An independent script of the audit (its own seed, drizzle's migrator, the real migration folder) gave the five tables equal, 30 memberships equal to the old team and state, an empty `foreign_key_check` and foreign keys on; with them on during the migration it lost all 15 call-up entries, all 15 marks and the memberships. |
| A team deletion leaves no player without a membership, and never deletes a player who is in another team or their call-up entries in that team's matches                                                                          | Pass                                                      | `deleteTeam` reads the team's player IDs, deletes the team and deletes, among those IDs, the players with no membership left, all in one `db.transaction` with bound parameters. `team-repository.shared*.test.ts` and `team-repository.delete*.test.ts` pass, the random-data property included.                                                                                                                                                                                                             |
| The frozen list and the data-migration test are green, and the data migration holds only its `INSERT … SELECT`                                                                                                                    | Pass                                                      | `migrations-frozen.test.ts`, `data-migrations.test.ts` and `migrations-files.test.ts` (`bundle.ts`, what the device runs, equals the `.sql` files) pass. `0002_abnormal_siren.sql` is the header, the marker and one `INSERT INTO … SELECT`. The four `sha256sum` values equal the frozen list, no line of the list was ever removed or changed, and no migration file was touched after the commit that added it.                                                                                            |

### New item of `docs/security.md`, ADR-011 decision 4 (S5)

"A migration never deletes data": **Pass**.

- Foreign keys are off only while the migrations run. `openAppDatabase` runs `journal_mode = WAL`, `foreign_keys = OFF`, `migrate`, `foreign_keys = ON`, and publishes the database only after the last one. A throw at any step, the last pragma included, closes the connection (`database.foreign-keys.test.ts`). No other code in `src/` changes the pragma; the two `PRAGMA foreign_keys` lines inside `0003` do nothing inside the migrator's transaction (`BEGIN` … `COMMIT` or `ROLLBACK`, read in the installed `drizzle-orm` 0.45.4).
- The data migration holds only its `INSERT`.
- No committed migration is edited: `0000` is unchanged from `main` and the frozen list matches.
- The migration that rebuilds a table (`0003`) is tested on a database shaped like the real one. It copies `id`, `name` and `number` before it drops the old table, and `0002` has copied `team_id` and `is_active` before that. The foreign keys of `call_up_entries` and `memberships` still point to `players`, with their cascades.
- Deleting a team leaves no player who is in no team (above).

### No new call, dependency, permission or log (S5)

| Check                                                                               | Result                                                                                                                                                                                                                                                                                                                                      |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Network calls                                                                       | None added. No `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource` or URL in the added lines of `src/`, or anywhere in non-test `src/`.                                                                                                                                                                                                   |
| `console` and other logs                                                            | None in non-test `src/`, and no comment that disables a rule.                                                                                                                                                                                                                                                                               |
| Dependencies                                                                        | None. `package-lock.json` is unchanged, and `package.json` differs by one script, `db:generate:custom` (drizzle-kit, already a development dependency, and the bundle script). The new tests import only packages already there and Node built-ins.                                                                                         |
| Permissions and native configuration                                                | `git diff` of `app.json`, `app.config.js`, `plugins/` and `eas.json` is empty.                                                                                                                                                                                                                                                              |
| Workflows, scripts, `osv-scanner.toml`, ESLint and Jest configuration               | Unchanged.                                                                                                                                                                                                                                                                                                                                  |
| Routes, links, interface and domain (`src/app`, `src/ui`, `src/i18n`, `src/domain`) | Unchanged.                                                                                                                                                                                                                                                                                                                                  |
| Database file (SEC-T026-3)                                                          | `openDatabaseSync("planificador.db", { useNewConnection: true })`, same name as on `main` and no `directory` argument, so it stays in `Documents/SQLite`; `with-backup-exclusion.js` and the version of `expo-sqlite` are unchanged. `database.test.ts` asserts the missing argument. No `ATTACH`, `VACUUM INTO` or other copy of the data. |
| Children's data in the repository                                                   | The names in the new fixtures and Maestro flows are made up. `review.md` of this spec must get counts only, as T013 says.                                                                                                                                                                                                                   |

### "Audit of each change", the other items

- Met and touched by D1: queries only through Drizzle with bound parameters (no new `sql` template in non-test `src/`; `execSync` runs fixed pragmas only); `useNewConnection: true`; `better-sqlite3` imported only from `tests/`; an import still writes in one transaction, now one player and one membership at a time, with parameters.
- Met, and D1 does not touch them (confirmed by the unchanged files): `android.allowBackup: false`, the backup-exclusion plugin listed once, the six blocked permissions, the plain `app.config.js`, the camera configuration and its plugins, the camera and QR import rules, route parameters and links, deletions only from a confirm button, no `zustand/middleware`, workflow permissions and pinned versions.
- Not checked again: the items that need a prebuild or a Gradle build (the Android manifest and its backup XML, `AppDelegate.swift`, `Info.plist`, the APK). Their inputs (`app.json`, `app.config.js`, `plugins/`, `package-lock.json`) are the same as on `main`.

### Scanners

Run on 2026-12-27, as `scripts/verify.sh` calls them: `npm audit --omit=dev` with `check-npm-audit.mjs`, no unapproved high or critical advisory; `osv-scanner`, "No issues found" (21 filtered by the approved exceptions, none added); `gitleaks git`, 387 commits, no leaks; `semgrep` (`p/typescript`, `p/react`, `p/secrets` on `src` and `scripts`), exit 0 with no finding.

Tests run by the audit: 27 suites, 239 tests, all passed (`npx jest … --runInBand --coverage=false` on the migration, database, schema and team-deletion files). `scripts/verify.sh` and the whole suite were not run by this role.

### Findings

| ID         | Severity | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Status |
| ---------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| SEC-004-01 | Minor    | The local `main` (`03ffeea`) is 141 commits behind `origin/main` (`72eab77`). `scripts/review.sh` takes `main` as its base by default, and T012 (S5, S7) checks with `git diff main`: against the old ref the diff also holds spec 003 and later small changes, so `app.json` and `plugins/` do not show as unchanged, Codex may review far more than D1 and the list of changed tests of S7 comes out wrong. Update the local `main`, or pass `origin/main` as the base, and check which base `codex-review.md` records. No code change. Fixed on 2026-12-27: the local `main` was updated to `72eab77`, and the Codex review takes `origin/main` as its base. | Fixed  |

### Not verified

- Nothing ran on a device, a simulator or an emulator. The migration and the pragmas were exercised with `better-sqlite3`, not with the SQLite of `expo-sqlite`. That is what T011 and T013 show.
- T011 is not ticked and this file has no Maestro output of it (its commit says "not yet run"). The plan counts on that upgrade over the build of `main` before the install on the iPhone, and S2 of T012 asks for it.

## Codex review · D1 (T012, phase 8, scenario S3)

Run on 2026-12-27 06:22 with `scripts/review.sh specs/004-players-in-several-teams origin/main`, on commit `c246eaf` of `claude/adoring-volta-h6xzoq`. The full output is in [codex-review.md](codex-review.md), which records `origin/main` as its base (SEC-004-01).

**Verdict: no blocking finding.** One important and one minor finding, both about tests, not about the app's code. Both were fixed on 2026-12-27, approved by Fernando (below).

| ID       | Severity  | Finding                                                                                                                                                                                                                                                                                                              | Proposed fix                                                                                                                                                                    | Status |
| -------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| F-004-01 | Important | The upgrade check can miss corrupted player data (`e2e/004-upgrade-check.yaml:42`). `"5\|.*5, Carla.*"` accepts the lone Android text `5`, so Carla's name is never checked. Bea's and Fran's assertions check the name and not the number. This falls short of T011 S2, "each team's players with number and name". | Assert each seeded player's name and number together, in their row, on both platforms; update `upgrade-flow.ts`; add negative controls for a changed name and a changed number. | Fixed  |
| F-004-02 | Minor     | `RF-016: is_active is true by default` (`src/data/schema.checks.test.ts:156`) now passes whatever the schema's default is, because the fixture `addPlayer` always supplies `isActive` (`tests/data/schema-fixtures.ts:85`). Other schema checks still cover the default.                                             | Leave `isActive` out of the fixture's insert when the caller does not give it, or insert the membership without that column in this test.                                       | Fixed  |

| Category of the review                         | Result                                                                  |
| ---------------------------------------------- | ----------------------------------------------------------------------- |
| Requirements, examples and scope               | No other finding. The requirements of D2 are still pending, as planned. |
| Constitution, layers, conventions and glossary | No finding                                                              |
| Tests kept and effective                       | F-004-01 and F-004-02. No deleted or skipped test.                      |
| Security                                       | No finding                                                              |
| Explanations and reports                       | No finding in the reports there are. `summary.md` is T014's.            |
| Simplicity, clarity and efficiency             | No finding                                                              |

Codex's sandbox is read-only, so Jest did not run in this review; the test run is in "Verification · D1".

**The explanations of `plan.md` against what was done.** They match for D1 in behaviour and in production code: three migrations (two generated, one data migration), the files of `src/` and `package.json` that "Files of D1" names, `call-up-repository.ts` unchanged, and nothing changed in `src/app`, `src/ui`, `src/i18n` or `src/domain`. The list of test files in "Files of D1" is incomplete: the branch has more test files and helpers than it names. Most are named in `tasks.md`; these five are in neither: `src/data/database.source.test.ts`, `src/state/squad-store.squad.failures.test.ts`, `tests/data/memberships-upgrade.ts`, `tests/data/migration-memberships.boundaries.test.ts` and `tests/data/migration-memberships.files.test.ts`. The upgrade on the simulator and the emulator that "To check it" describes (T011) has not run yet.

**Fixes (2026-12-27, approved by Fernando: «Corrige los dos»).** Tests only, no production code. Written by the Test designer role.

- **F-004-01:** the check asserts each seeded player's number and name together, on the team screen by the row's exact label and in the grid by position under the player's P1 cell. `tests/e2e/004-upgrade.rows.test.ts` holds the negative controls (changed number, changed name, the old pattern). The same commit changes one iOS step: the player's screen is a sheet without a Back button, so the flow now swipes it down.
- **F-004-02:** `addPlayer` no longer supplies `isActive`, and the test also inserts a membership without the column.
- **Verification:** `scripts/verify.sh` green on the fixed code: 588 suites and 7684 tests passed, Expo Doctor 20/20, no new advisory, leak or static-analysis finding. Mutation testing skipped (no domain change).
- **Maestro, partial:** the Test designer reports that the seed and the check passed on an iPhone 17 simulator and an API 37 emulator, with Release apps already installed there, of an unrecorded commit. This is not T011: nothing was installed over the build of `main`. The Android run was before the iOS swipe edit, which touches no Android step.
- **Not reviewed:** Codex has not reviewed these two commits.

### Second run, on the fixes

Run on 2026-12-27 08:36 on commit `b0fc0da`, against `origin/main`, asked for by Fernando («lanza otra vez la revision»). [codex-review.md](codex-review.md) now holds this run; the first one is in commit `443c029`.

**Verdict: no blocking and no important finding.** F-004-01 and F-004-02 are addressed. This replaces "Codex has not reviewed these two commits" above.

| ID       | Severity | Finding                                                                                                                                                                                                                      | Proposed fix                                                                                                                                    | Status |
| -------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| F-004-03 | Minor    | The list of changed tests is incomplete (`specs/004-players-in-several-teams/plan.md:19`): `src/state/squad-store.squad.failures.test.ts`, whose injected failure moved from `players` to `memberships`, is in neither list. | Name the file and its two tests in T009's report in `tasks.md`, with the reason for the change, and add the other omitted helpers listed above. | Fixed  |

No other finding in any category. Jest did not run (read-only sandbox). The upgrade of T011 and the device check of T013 are still pending.

**Fix of F-004-03 (2026-12-27, approved by Fernando: «Corrige F-004-03»).** Documentation only: the five files are named in the entries of T002, T006 and T009 in `tasks.md`. `plan.md` is left as approved.
