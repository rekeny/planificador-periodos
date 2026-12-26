# Review · 004 Players in several teams

## Pre-implementation analysis (phase 4)

First pass on 2026-12-26, by the reviewer subagent with a clean context. The commit was not recorded (this pass had no shell). Inputs: `spec.md` (Clarified), `plan.md` and `tasks.md` (Draft), `docs/decisions/ADR-011-players-in-several-teams.md` (Proposed), ADR-004, `AGENTS.md`, `docs/constitution.md`, `docs/architecture.md`, `docs/security.md`, `.agents/roles/reviewer.md`, specs 001 and 003 (RF-016, RF-073 and the order of a team's code), and the code the plan makes claims about: `src/data/database.ts`, `schema.ts`, `player-repository.ts`, `team-repository.ts`, `team-import-repository.ts`, `migrations/0000_*.sql`, `src/state/team-share.ts`, `src/state/squad-store.ts`, `src/ui/team-delete-actions.tsx`, `src/i18n/es.json`, `scripts/bundle-migrations.mjs`, `tests/support/test-database.ts`, `tests/data/migration-sql.test.ts` and the tests of `src/data/database*.test.ts`.

No blocking finding. Eight important findings should be fixed (or accepted by Fernando as pending) before approval; the rest are minor.

| #    | Finding                                                                                                                                                                  | Severity  | Status |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- | ------ |
| P-01 | T007 installs the migration on Fernando's real data before T008's Codex and Security review, with no backup and no way back                                              | Important | Open   |
| P-02 | T013 changes the type of `teamContents`, which `team-delete-actions.tsx` and `edit.tsx` still read as `{ players, matches }`: the commit cannot pass `typecheck`           | Important | Open   |
| P-03 | E-110 lists «Cadete B» as "Eva 10 and Juan 7", against RF-016 (Juan 7 first); T009 repeats it                                                                            | Important | Open   |
| P-04 | Tests of closed specs that T002 and T003 must change are not all named (rule 4), and one of them inverts an assertion (foreign keys on before the first `CREATE`)         | Important | Open   |
| P-05 | Question 3 (the empty team's message) is a behaviour change of spec 001 that no "Changes to spec 001" line and no example states; T020 has no fixed "Done when" for it    | Important | Open   |
| P-06 | The data-migration exception is bounded in words and by one test of 0002 only; nothing checks later data migrations or that a committed migration is never edited         | Important | Open   |
| P-07 | Between T003 and T005 the guard test of the frozen QR codes and the exported `migrateTestDatabase` can reproduce or hide the danger; the plan does not say how they change | Important | Open   |
| P-08 | The plan's "Files" list and T013 omit files the tasks touch (`edit.tsx`, `team-repository.ts` in D2, `player-form.tsx`)                                                  | Important | Open   |
| P-09 | No runtime `PRAGMA foreign_key_check`: the reason given (principle 6) is weak; the real reason (it would run after `COMMIT`) is not written, and the device data is never checked | Minor     | Open   |
| P-10 | `openTeam` makes the whole team screen `notFound` if the extra read of every team's players fails                                                                        | Minor     | Open   |
| P-11 | T004, T005 and T011 are likely over three hours                                                                                                                          | Minor     | Open   |
| P-12 | E-122's second half and RF-136's "deactivated in this team is not listed" have no D2 task or scenario named                                                              | Minor     | Open   |
| P-13 | ADR-004's counter edit is planned (T001), not made; its approval is not one of the plan's questions                                                                      | Minor     | Open   |
| P-14 | `docs/architecture.md` still says `.prettierignore` leaves out "the migrations that drizzle-kit generates"; ADR-011 and T001 do not touch it                             | Minor     | Open   |
| P-15 | Stale wording in the spec: E-101 says "(proposal, D135)" after D135 was answered                                                                                         | Minor     | Open   |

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
