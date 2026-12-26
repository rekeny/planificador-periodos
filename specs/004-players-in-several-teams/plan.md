# Plan · 004 Players in several teams

- **Spec:** [spec.md](spec.md) (RF-131–RF-147, E-101–E-127, D130–D145)
- **Level:** Large
- **Status:** Approved <!-- Draft | Approved -->
- **Approved by:** Fernando, 2026-12-26 (chat, «Apruebo todo»), together with the spec, `tasks.md` and ADR-011; it also covers ADR-004's counters (RF-148, E-128, D146)
- **ADR:** [ADR-011](../../docs/decisions/ADR-011-players-in-several-teams.md) (Accepted, 2026-12-26): the glossary terms of D139, data migrations and the two tests that bound them, and migrations run with foreign keys off. Decision 2 was accepted by Fernando on 2026-12-26 (question 2); the ADR is accepted with the spec and this plan, in one answer (see "Deliveries").
- **Deliveries:** two, D1 and D2, after a documentation-only PR (ADR-004; decided by Fernando on 2026-12-26, question 1).

Task IDs are per spec, as ADR-004 says (task IDs "stay per spec", confirmed by Fernando on 2026-12-03 in ADR-008): T001–T033 here are tasks of spec 004. The RF, E and D IDs are the global ones. The order of the IDs is the order of work. The tasks were renumbered after the phase 4 analysis; the old numbers are mapped in "Response to the phase 4 analysis".

## Explanation before running

- **What:** today a player belongs to the one team where the coach created them. After this spec, the coach can put a player who already exists into a second or third team with a new button, «Añadir de otro equipo», in the «Jugadores» header of the team's screen. It is the same player everywhere (one name, one number), but each team keeps its own «Desactivado» state, its own matches and its own warnings. Deleting a team no longer deletes the players who are also in another team. The work comes in two parts: first the database changes shape under the existing app with nothing visible to the coach (D1), then the new button, screen and texts arrive (D2).
- **How:** 33 tasks, one commit each.
  1. **Documents (T001).** ADR-011 is written into the glossary, the conventions and the commands; the counters of ADR-004 move on to RF-148, E-128 and D146; the spec goes to "In progress".
  2. **D1, the database (T002–T014).** First the safety net, before any table changes: the app learns to run migrations with foreign keys off (T002); the schema tests of spec 001 read the migrated database instead of the SQL text (T003); two tests freeze every committed migration and bound the hand-written data migrations (T004); databases shaped like the ones of before this spec, and the QR codes they give today, become fixtures (T005). Then the change of shape, in a pattern called "expand, migrate, contract": a new table `memberships` is added and filled with one row per existing player (T006); every write of a player also writes their membership (T007); every read goes through the memberships (T008); the two old columns of `players`, `team_id` and `is_active`, are removed, and deleting a team starts deleting only the players left in no team (T009). The upgrade is then tried on random data, with the danger shown and with a failure halfway (T010), and on the simulator and the emulator over the current app (T011). Codex and Security review D1 (T012) **before** Fernando installs it over his real data on his iPhone (T013), and D1 closes with its summary and PR (T014).
  3. **D2, the feature (T015–T033).** The rules as pure functions: which players of other teams can be added, grouped by team (T015); a player's other teams, and what deleting a team deletes (T016). The data function that adds players to a team in one transaction (T017), and a shared player through the stores of specs 001–003 (T018). The state: the open team knows its players' other teams and whether the button shows (T019); the deletion counts (T020); the squad action that adds (T021) and a small store for the choice screen (T022). The screens: the grouped list read as checkboxes (T023), the screen «Jugadores de otros equipos» (T024), the button in the «Jugadores» header (T025), «También en» and the two notes on the player's screen (T026), the new deletion message (T027). Dated notes in specs 001 and 003 (T028), Maestro (T029), version 1.2.0 (T030), the review (T031), the device test on the iPhone (T032) and the close (T033).
  - **Files of D1.** Code: `src/data/database.ts`, `src/data/schema.ts`, `src/data/migrations/` (three new migrations, two generated and one data migration, with their snapshots, the journal and `bundle.ts`, all made by the scripts), `src/data/player-repository.ts`, `src/data/team-repository.ts`, `src/data/team-import-repository.ts`, `src/data/records.ts` (a comment only), `src/state/squad-player-actions.ts`, `package.json` (one script). `src/data/call-up-repository.ts` is read and only changes if `createPlayerInMatch` needs it (it already calls `createPlayer` inside its transaction). Documents (T001): `docs/architecture.md`, `AGENTS.md`, `docs/security.md`, `docs/decisions/ADR-004-global-ids-and-deliveries.md`, `.prettierignore` (its comment), `specs/004-players-in-several-teams/spec.md` (status). Test helpers: `tests/support/test-database.ts`, `tests/data/database-fixtures.ts`, `tests/data/schema-fixtures.ts`, `tests/data/team-delete-fixtures.ts`, `tests/data/migration-sql.ts`, `tests/support/edit-team-delete.ts`, `tests/support/match-session-call-up.ts`, `tests/support/new-match-fixtures.ts`, `tests/support/player-screen.ts`, `tests/support/team-share-fixtures.ts`; new `tests/support/pre-004-database.ts`, `tests/support/pre-004-team-codes.ts`, `tests/support/pre-004-arbitraries.ts`, `tests/data/frozen-migrations.ts`. Tests of specs 001–003 that change (named, with their replacement, in each task): `src/data/database.test.ts`, `src/data/database.devtools.test.ts`, `src/state/database-ready.test.ts`, `tests/data/migration-sql.test.ts`, `tests/data/migrations-files.test.ts`, `tests/data/test-database.test.ts`, `src/data/schema.cascades.test.ts`, `src/data/player-repository.active.test.ts`, `src/data/player-repository.update.test.ts`, `src/data/team-repository.delete.test.ts`, `src/data/team-import-repository.test.ts`; `src/data/call-up-repository.test.ts` gains tests and changes none. New tests: `tests/data/migration-foreign-keys.test.ts`, `tests/data/migrations-frozen.test.ts`, `tests/data/data-migrations.test.ts`, `tests/data/pre-004-team-codes.test.ts`, `tests/data/migration-memberships.test.ts`, `.properties.test.ts` and `.failures.test.ts`, `src/data/player-repository.memberships.test.ts`, `src/data/team-repository.shared.test.ts`. End to end: `e2e/004-upgrade-seed.yaml`, `e2e/004-upgrade-check.yaml`, `e2e/README.md`, `tests/e2e/004-upgrade.test.ts`. Records: `review.md`, `codex-review.md`, `summary.md`.
  - **Files of D2.** New: `src/domain/other-team-players.ts`, `src/domain/team-deletion.ts`, `src/data/membership-repository.ts`, `src/state/squad-team-memberships.ts`, `src/state/squad-add-from-another-team.ts`, `src/state/add-from-another-team-store.ts`, `src/ui/other-team-player-list.tsx`, `src/ui/player-teams-note.tsx`, the route `src/app/teams/[teamId]/add-from-another-team.tsx`, `tests/support/membership-arbitraries.ts`, and the test files named in each task. Changed: `src/data/team-repository.ts` (`countTeamMatches` in place of `countTeamContents`), `src/state/squad-store.ts`, `src/state/squad-team-deletion.ts`, `src/state/app-stores.ts`, `src/ui/team-sections.tsx`, `src/ui/player-actions.tsx`, `src/ui/player-form.tsx` (only if the header slot is needed, T026), `src/ui/team-delete-actions.tsx`, `src/app/teams/[teamId]/index.tsx`, `src/app/teams/[teamId]/players/[playerId].tsx`, `src/app/_layout.tsx`, `src/i18n/es.json`, `app.json` (version), `tests/support/team-screen.ts`, `tests/support/team-matches.ts`, and the tests of spec 001 named in T020 and T027. Read and unchanged: `src/app/teams/[teamId]/edit.tsx` (it passes the store's `teamContents` to `TeamDeleteActions`, whose type follows it) and `src/app/+native-intent.ts`. Documents: `specs/001-planificador-v1/spec.md` and `specs/003-share-team-qr/spec.md` (dated notes), `e2e/004-*.yaml`, `e2e/README.md`, `review.md`, `codex-review.md`, `summary.md`, `spec.md` (status "Closed").
- **Why:**
  - **A table of memberships.** A player who is in two teams needs two active states, one per team, and one name and number. So name and number stay in `players`, and "this player is in this team, active or not" becomes a row of `memberships`, with the team and the player as its key, so a player can be at most once in a team (RF-131). Deleting a team deletes its memberships through the cascade, and the data layer then deletes the players left with no membership (RF-142). Discarded: keeping `players.team_id` as the "home team" (the column would say something false, see ADR-011), and copying the player into each team (that is today's RF-020, which the spec replaces).
  - **The safety net first.** The tests that would see a lost row, an edited migration or a changed QR code are written while the database still has its old shape (T002–T005), so each later step is checked by tests that were green before it.
  - **Expand, migrate, contract.** Changing the shape of a table that holds real data is safest in steps that each leave a working app: first add the new table and fill it (expand), then make the code write and read it (migrate, in two steps: writes, then reads), then remove what is no longer used (contract). Each step is one task with its own tests, and the three migrations run on the coach's device together, in one transaction, so the device never sees a half-done state.
  - **Foreign keys off while migrating (ADR-011).** To remove a column SQLite rebuilds the table, and dropping the old `players` with foreign keys on would delete, through the cascades, every call-up entry and mark of every saved match. The pragma that drizzle-kit writes into the migration does nothing inside the migrator's transaction, so the app has to turn foreign keys off before the migrator starts, and on again after it. A test proves the danger first (T002), before the real migration exists.
  - **One data migration written by hand (ADR-011, accepted by Fernando, question 2).** drizzle-kit cannot know that every player must get a membership with their old team and state; one `INSERT … SELECT` statement does it, inside a migration that drizzle-kit creates empty. Two tests keep the exception bounded: every committed migration is frozen by its SHA-256, and a data migration may hold only `INSERT` and `UPDATE` (T004).
  - **Nothing visible changes in D1.** All the existing reads keep their contract: `listPlayers(db, teamId)` still returns the team's players with `teamId` and `isActive`, now taken from the membership. So the state, the screens and the domain of specs 001–003 do not change in D1, and their tests prove that nothing broke.
  - **Two deliveries, and the review before the real data.** The migration is the one part that cannot be undone on a coach's device (there is no backup, by principle 5, and no way back to an older build). D1 puts it in front of Codex and Security first and Fernando's real data afterwards, with a small diff and every old test as a safety net, before the feature is built on it. D2 is the feature, which is useless without D1 and can be changed after D1 if Fernando wants (AGENTS.md, "Deliveries"). The cost: two PRs, two reviews and two device tests. Discarded: one delivery (a review of the migration lost inside a large diff, and Fernando's data meeting the migration only at the very end), and a split by layers with the domain and state in D1 (the domain rules of the feature would reach `main` with nothing that uses them, against principle 6).
  - **The rules live in the domain.** Who can be added (and how they are grouped and sorted), a player's other teams, and what deleting a team deletes are pure functions in `src/domain/` (constitution 16). The rules that already exist do not change: the repeated-number warning and the call-ups take the players of one team, and those players now carry the state of that team (RF-133, RF-134). The data layer keeps one invariant, "no player without a team", by deleting in the same transaction the players that a team deletion leaves with no membership.
  - **The QR code does not change.** A team's code lists its players in the order the database gives them, which spec 003 never wrote down: by player ID. This plan fixes that order: by player ID, ascending, and the spec now says so in "Changes to spec 003". It keeps the code of every unchanged team byte for byte as before (RF-146), which sorting them as RF-016 would not (a team whose players were not created in number order would get another code). Codes made by today's app are frozen as literals and compared after the upgrade from T005 on.
  - **A small store for the choice screen.** The players chosen live in a store made for that screen only, like the import screen of spec 003, so leaving the screen or closing the app adds nothing (RF-138), and the screen only draws what the store says.
- **To learn:**
  - **SQLite and Drizzle:** foreign keys and `ON DELETE CASCADE`; why `PRAGMA foreign_keys` is set outside a transaction; how SQLite removes a column by rebuilding the table (`CREATE TABLE __new_players`, `INSERT … SELECT`, `DROP TABLE`, `ALTER TABLE … RENAME`); a composite primary key (`primaryKey({ columns: [...] })`); joins with `innerJoin`; `notExists` and a subquery to delete the players with no team; nested transactions (`db.transaction` inside another becomes a savepoint); migrations as a journal that runs only what is new, and why an edited migration would never run again on a device; a SHA-256 as the fingerprint of a file.
  - **TypeScript:** `Pick<Player, "id" | "teamId">` to ask a function for only what it uses; `ReadonlySet` and read-only arrays; grouping with a `Map` and keeping the order stable.
  - **React and React Native:** a `SectionList` with a header per team; accessibility of a multi-select (`accessibilityRole="checkbox"`, `accessibilityState={{ checked }}`, `accessibilityRole="header"`, a disabled button with `accessibilityState={{ disabled: true }}`); the same player in two sections with two different keys; a ref that stops a double press.
  - **Expo Router:** a new route under `src/app/teams/[teamId]/`, its title in the layout, `router.back()` after saving, and `useFocusEffect` to read when the screen is shown.
- **To check it:**
  - **D1:** `npm run verify` green after each task. On the iOS simulator and the Android emulator, install the current app from `main`, create teams, players and matches with the flow `004-upgrade-seed`, install D1 over it and run `004-upgrade-check`: everything is as before (T011). After Codex and Security have reviewed D1 (T012), on your iPhone with your real data, install D1 over the app and check the list of T013: every team, player, deactivated player, match and grid as before, «Compartir equipo» still shows a code, and nothing new shows anywhere. **From then on, never install an older build over it:** an older build cannot open the migrated database.
  - **D2:** in a team, «Añadir de otro equipo» appears in the «Jugadores» header only when another team has someone who is not in this team; it opens «Jugadores de otros equipos», grouped by team; choose two players, «Añadir», and they are in the team, active; change the number of one of them from the other team and see it change in both; deactivate him in one team and see him active in the other; delete a team with a shared player and read the new message; delete an empty team and read «Se borrarán también sus 0 partidos. No se puede deshacer.»; the player's screen says «También en: …». VoiceOver reads each row as a checkbox. The list is in T032.
- **Pending:** nothing waits for an answer. Fernando answered the seven questions on 2026-12-26 in the chat with «Acepto todas», the recommended option of each, and the two questions of the phase 4 analysis with «Sí a las dos»:
  1. **Deliveries:** two, D1 and D2.
  2. **ADR-011, decision 2:** accepted: one data migration, created empty with `npm run db:generate:custom`, only `INSERT` and `UPDATE`.
  3. **The empty team's message:** a team with no player to delete uses the new text, so an empty team reads «Se borrarán también sus 0 partidos. No se puede deshacer.» (recorded in the spec: RF-143, E-121, "Changes to spec 001").
  4. **A copy of the data before D1:** option B, no copy. The review of D1 comes before the install on the iPhone (P-01).
  5. **The iPad:** its signing profile expired on 2026-12-26, so the device tests T013 and T032 use the iPhone only; reading a code from another real device is not checked.
  6. **Version:** 1.2.0 in D2, as a task (T030).
  7. **The two decisions taken from existing behaviour:** a failed read when «Jugadores de otros equipos» opens shows «No se ha encontrado: puede que se haya borrado.», and after a failed «Añadir» the message stays until the next «Añadir» (recorded in the spec: RF-138).
  8. **Order of the review (phase 4 question 1):** the Codex and Security review of D1 runs before installing D1 on the iPhone (T012 before T013).
  9. **ADR-004's counters (phase 4 question 4, P-13):** Fernando's approval of this plan covers moving them to the next free IDs, RF-148, E-128 and D146 (T001).

## Constitution check

| Principle                              | Met? | How                                                                                                                                                                                                                                                                                                                          |
| -------------------------------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Inform, never block                 | Yes  | A shared player's number may be repeated in any of their teams; the warning is worked out per team and nothing is refused (RF-134, D142). The choice adds whoever is chosen; the only refusal is the spec's: a save that fails, or a player gone or already in the team, which is a failed save (D141 d).                    |
| 2. Nothing changes by itself           | Yes  | A shared player's name and number change only when the coach saves them (RF-132); call-up snapshots keep theirs (RF-019). Adding is written only on «Añadir» (RF-138). Deleting a team never deletes a player who is in another team (RF-142). The migration changes no value: it moves each one to its new place.           |
| 3. Offline, data only in a team's QR   | Yes  | No network, no new package. A team's code carries only that team and its players, in the same format and order as before (RF-146); an import links nothing (RF-147). No copy of the data leaves the device for the device test (question 4, option B).                                                                       |
| 4. Every tap is saved at once          | Yes  | «Añadir» is one transaction, saved before the screen closes (RF-138); a team deletion is one transaction (RF-142); the three migrations run in one transaction, all or nothing (RF-145). Leaving or closing the choice adds nothing, because nothing is written before «Añadir».                                             |
| 5. Children's data                     | Yes  | No new place stores data (the new table is in the same database, already out of the backups); no `console`; deleting a team leaves no row of a player who is in no team, so a name never outlives the coach's deletion. No copy of the data on the Mac (question 4, option B).                                               |
| 6. Simple                              | Yes  | One table more, one name and one number per player, no "choose all" (D144), no merge (D131), no removal (D130). The feature is the second real case of the same child in two teams (spec, "Purpose"). The migration guards are two tests, not a framework.                                                                   |
| 7. In Spanish                          | Yes  | The eight new keys of the spec's table go to `es.json`; `error.saveFailed` and `notFound.message` are reused. Team names in the choice are data, not texts.                                                                                                                                                                  |
| 8. The repository is the source        | Yes  | Spec, plan, tasks, ADR-011, the migrations, the frozen list, the upgrade fixtures, the device checks and the reviews go to `main` in the three PRs; Fernando's answers are recorded in the spec and here.                                                                                                                    |
| 9. A single rules file                 | Yes  | `AGENTS.md` gets the new command row through ADR-011; no rule outside it.                                                                                                                                                                                                                                                    |
| 10. Machines check and people decide   | Yes  | The migration is checked by tests on real-shaped and random data, with a test that shows the danger it avoids; "never edit a migration" and "only `INSERT` and `UPDATE`" are tests (T004); the rules, the transaction and the screens are tests. Only a real device shows Fernando's own data after the update (T013, T032). |
| 11. Whoever writes does not review     | Yes  | Codex reviews each delivery with `scripts/review.sh`; Security audits both (data and a migration in D1; a new route, data and navigation in D2), each time before the device test.                                                                                                                                           |
| 12. Nothing is invented                | Yes  | Every behaviour is in the spec (D130–D145, and the plan's questions 3 and 7, recorded in its Clarifications). The order of the players in a code (by ID) is what the app does today, now written in the spec.                                                                                                                |
| 13. Process proportional to the change | Yes  | Large: full flow, two deliveries, one ADR.                                                                                                                                                                                                                                                                                   |
| 14. Small, checkable steps             | Yes  | 33 tasks of at most three hours, one commit each, `verify.sh` green after each (every commit passes `typecheck`); the migration in steps that each leave a working app.                                                                                                                                                      |
| 15. Nothing is coded without approval  | Yes  | Plan and ADR-011 are drafts; no code before Fernando approves the spec, the plan and ADR-011, in one answer, and D2 starts only after he approves its revised part (ADR-004).                                                                                                                                                |
| 16. Rules only in `src/domain/`        | Yes  | `otherTeamGroups`, `alsoInTeams` and `teamDeletion` are pure functions; `duplicateNumbers` and the call-up functions are unchanged and get the players of one team. The interface only draws what the state gives it, the choice of which deletion text to show included.                                                    |
| 17. A single code style                | Yes  | Existing layers and limits; the new names enter the glossary through ADR-011 in T001, before any code.                                                                                                                                                                                                                       |
| 18. Tests look for bugs                | Yes  | Upgrade tests from the old schema on real-shaped and random data, with a negative control; every old test kept, and each one that changes is named with an equal or stronger replacement; the seven kinds of scenario per task (phase 5); mutation ≥ 80 % and coverage ≥ 90 % of `src/domain/` in D2.                        |
| 19. Explain before and after           | Yes  | This section, and `summary.md`, one section per delivery (T014, T033).                                                                                                                                                                                                                                                       |

## Deliveries

Decided by Fernando on 2026-12-26 (question 1). As ADR-004 asks for a split spec:

1. **Documentation PR,** branch `004-players-in-several-teams-spec`: `spec.md`, this plan, `tasks.md`, the phase 4 `review.md` and ADR-011. Before it is merged, the orchestrator makes the commit "004: approval recorded", which writes Fernando's approval, dated and with his words, in "Approved by" of `spec.md` and this plan, sets the spec's status to "Approved" and this plan's to "Approved", and sets ADR-011 to "Accepted" with the date and his words in "Decided by". Its text says that the approval also covers ADR-004's counters (P-13). It is not a task.
2. **D1 · Memberships in the database, nothing visible,** branch `004-players-in-several-teams-d1`: T001–T014, phases 5 to 9, its own PR "004 D1: players and memberships in the database". Phase 8 (T012, Codex and Security) comes before the device test (T013), and the PR and `summary.md` close it (T014). The spec goes to "In progress" in T001 and stays there.
3. **D2 · Players in several teams for the coach,** branch `004-players-in-several-teams-d2`: T015–T033, in the same order (review T031, device test T032, close T033). Before it starts, the Planner reviews D2's part of this plan and of `tasks.md` with the lessons of D1, records the changes in "Deviations", and Fernando approves it again. Its PR "004 D2: add players from another team" ends with T033, which sets the spec to "Closed".

## Design

### Data

**Schema after the spec (`src/data/schema.ts`):**

```ts
export const players = sqliteTable("players", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  number: text("number").notNull(),
});

/** A player in one team, with their state there (RF-131, RF-133). */
export const memberships = sqliteTable(
  "memberships",
  {
    teamId: integer("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),
    playerId: integer("player_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  },
  (table) => [
    primaryKey({ columns: [table.teamId, table.playerId] }),
    index("memberships_player_id_idx").on(table.playerId),
  ],
);
```

`teams`, `matches`, `call_up_entries` and `marks` do not change. `call_up_entries.player_id` keeps its cascade from `players`: a player is deleted only when they are in no team, and at that moment every match where they were called up is a match of a deleted team, already gone (a call-up only ever holds players of the match's team, RF-032, and a player leaves a team only when it is deleted, RF-141). The primary key `(team_id, player_id)` makes "at most once in the same team" a rule of the database too; the index on `player_id` serves "the other teams of a player" and the deletion of players with no team.

**The three migrations,** generated in this order (the journal keeps it):

| #    | Made by                                         | Task | What it does                                                                                                                                                                                                                                                                                                                                                                  |
| ---- | ----------------------------------------------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0001 | `npm run db:generate` (schema with both shapes) | T006 | `CREATE TABLE memberships` with its key, its foreign keys and its index.                                                                                                                                                                                                                                                                                                      |
| 0002 | `npm run db:generate:custom`, then two lines    | T006 | The marker `-- Data migration (ADR-011): only INSERT and UPDATE.` and ``INSERT INTO `memberships` (`team_id`, `player_id`, `is_active`) SELECT `team_id`, `id`, `is_active` FROM `players`;`` Nothing else.                                                                                                                                                                   |
| 0003 | `npm run db:generate` (final schema)            | T009 | Drops `players.team_id` and `players.is_active`. Expected: drizzle-kit's rebuild of `players` (`__new_players`, copy of `id`, `name`, `number`, `DROP TABLE players`, rename), wrapped in its own `PRAGMA foreign_keys` lines, which do nothing inside the migrator's transaction. The Implementer reads the SQL, writes it in the commit body, and the upgrade tests decide. |

- On a device that has the current app, the three run together in the migrator's one transaction (all or nothing, RF-145). On a new install the four run, the copy finding no player.
- **Foreign keys (T002, ADR-011).** `openAppDatabase` becomes: open, `PRAGMA journal_mode = WAL`, `PRAGMA foreign_keys = OFF`, `migrate`, `PRAGMA foreign_keys = ON`; a throw at any step closes the connection as today, so «Reintentar» starts again from a clean connection with foreign keys set again (the pragma belongs to the connection). In `tests/support/test-database.ts`, `migrateTestDatabase(db)` itself reads the state of foreign keys, turns them off, migrates and restores the state it found, so no caller can migrate with them on by accident; `createTestDatabase()` turns them on and calls it. The negative control has its own helper, `migrateWithForeignKeysOn(db)`, in the same file (the only one of `tests/support/` allowed to load `better-sqlite3`), named so that its use is visible.
- **No `PRAGMA foreign_key_check` at run time (ADR-011, decision 3).** SQLite's procedure runs that check before its `COMMIT`, so that a violation can roll the change back. Drizzle's migrator commits by itself, so a check run by the app after `migrate` would come after the commit: it could only tell, never undo, and the app has nowhere to tell it (no logs, principle 5; no screen for it in the spec). A check inside a migration would be a `PRAGMA`, which the data-migration rule does not allow, and it returns rows instead of failing. So the check runs in every upgrade test, on every fixture and on random old databases (T006, T010), and Fernando's real data is checked by his own eyes in T013 (row counts and grids as before), after the same upgrade has run on the simulator and the emulator over the current app (T011).
- **IDs after the rebuild.** The rebuild copies every `id`, so `call_up_entries.player_id` and `memberships.player_id` still match. SQLite remembers the largest ID ever given through `sqlite_sequence`; after the rebuild it is the largest ID still in the table, so a new player may get the ID of a player deleted with a team long ago. Nothing points to such an ID any more (its call-up entries went with its team), so it is harmless; a test checks that a new player's ID is above every ID in `players`, `memberships` and `call_up_entries` (T010).
- `package.json` gains `"db:generate:custom": "drizzle-kit generate --custom && node scripts/bundle-migrations.mjs"` (T006). `npx drizzle-kit check` in `verify.sh` keeps checking the journal.

**Migration guards (T004, ADR-011 decision 2).**

- `tests/data/frozen-migrations.ts` lists, for every committed migration, its journal tag, its journal `when` and the SHA-256 of its `.sql` file. `tests/data/migrations-frozen.test.ts` fails if a listed file or journal entry changed or disappeared, or if the journal has an entry that is not listed. Each migration task adds its line in the same commit (T006: 0001 and 0002; T009: 0003); a line is never changed. With it, the counts of applied migrations in the tests of spec 001 follow the journal's length, and the list itself pins the tags.
- `tests/data/data-migrations.test.ts`: a migration is a data migration when its snapshot has the same tables as the one before it (what `--custom` writes, confirmed in T004 on the installed drizzle-kit and written in the commit body). Every data migration carries the marker as its first line after drizzle-kit's header, no other migration carries it, and every statement of a data migration, comments removed, starts with `INSERT INTO` or `UPDATE`. It runs on the real folder and on scratch copies (as `tests/data/migrations-files.test.ts` does) with a data migration holding a `DROP`, a `CREATE` or an `ALTER`, and a generated migration carrying the marker: each copy must fail. The first migration, with no snapshot before it, is never a data migration. Because `--custom` copies the previous snapshot, `db:generate:custom` runs only with no schema change pending (in T006, right after 0001 is generated). If drizzle-kit writes the custom snapshot otherwise, the test identifies data migrations by the marker alone, the negative control "a generated migration with the marker" is dropped, and, with Fernando's approval before T004 is ticked, the change is recorded in "Deviations" and ADR-011 decision 2 is amended in the same commit.

**Repositories after D1 (T007, T008, T009).** Same names, and the same `PlayerRecord` shape (`id`, `teamId`, `name`, `number`, `isActive`; an interface in `records.ts`, not inferred from the schema), where `teamId` and `isActive` now come from the membership of the team asked for:

```ts
// src/data/player-repository.ts
/** RF-140: a new player in this team only, active there; the player and the membership in one transaction. */
export function createPlayer(
  db: AppDatabase,
  values: NewPlayerValues,
): PlayerRecord;
/** The team's players with their state in it, by player ID: the order of the team's code (RF-146). */
export function listPlayers(db: AppDatabase, teamId: number): PlayerRecord[];
/** RF-132: the name and number of a player who is in `teamId`, which every team of the player sees. */
export function updatePlayer(
  db: AppDatabase,
  teamId: number,
  playerId: number,
  values: PlayerEditValues,
): PlayerRecord | undefined;
/** RF-133: the player's state in `teamId` only. */
export function setPlayerActive(
  db: AppDatabase,
  teamId: number,
  playerId: number,
  isActive: boolean,
): PlayerRecord | undefined;

// src/data/team-repository.ts
/** RF-142: the team, its matches and memberships (cascades) and its players left in no team, in one transaction. */
export function deleteTeam(db: AppDatabase, teamId: number): void;
```

- **Writes first (T007).** `createPlayer` writes the player and the membership in one transaction; `createPlayerInMatch` (RF-035) already calls it inside its own transaction (a savepoint), so a failure of the call-up entry still leaves nothing (RF-140). `createTeamWithPlayers` (spec 003) writes the team, then each player and their membership, one player at a time, so the players' IDs follow the order of the code (T012 S9 of spec 003 pins it) (RF-147). `setPlayerActive` writes `memberships.is_active` as well as `players.is_active`. While `players.team_id` and `players.is_active` exist, every write fills them too, and the reads do not change yet: a test checks that after every write function the memberships mirror `players.team_id` and `players.is_active` exactly.
- **Reads next (T008).** `listPlayers` is `players` inner-joined with `memberships` on the team, `ORDER BY players.id`. Every state function of specs 001–003 calls it, so they all see each team's own state without a change (RF-133, RF-134). `updatePlayer` and `setPlayerActive` gain `teamId` (four parameters, the limit) and return the player as that team sees them: an update of a player who is not in that team changes nothing and returns `undefined`, as an unknown ID does today. `squad-player-actions.ts` passes the open team's ID; nothing else in the state changes. `countTeamContents` counts the team's memberships (the same number as today, since nobody is shared yet).
- **Contraction (T009).** The old columns go, and with them the writes that filled them. `deleteTeam` reads the team's player IDs, deletes the team (its matches, call-up entries, marks and memberships go by cascade) and deletes those players that have no membership left (`notExists`), all in one `db.transaction`. A player who is in another team keeps their row, their name and number, their other memberships and their call-up entries in the other teams' matches (RF-142, E-118). In D2 `countTeamContents` is replaced by `countTeamMatches` and `teamDeletion` (T020).

**Repositories added in D2 (T017, `src/data/membership-repository.ts`):**

```ts
/** RF-136, RF-144: every player of every team, one row per membership, by team ID then player ID. */
export function listAllTeamPlayers(db: AppDatabase): PlayerRecord[];
/** RF-137, RF-138: puts the players into the team, active, in one transaction; all or none. Throws if a player does not exist, is already in the team or is given twice, or the team does not exist. */
export function addMemberships(
  db: AppDatabase,
  teamId: number,
  playerIds: readonly number[],
): PlayerRecord[];
```

The refusals of D141 d are the database's own: the primary key refuses a player already in the team (or given twice), and the foreign keys refuse a player or a team that does not exist; any of them throws inside the transaction and nothing is written.

### Domain: types and functions

D1 changes nothing in `src/domain/`. `Player` keeps its fields; ADR-011 says what they mean now: a player as one team sees them. `duplicateNumbers`, `initialCallUp` and the functions that offer players for a call-up already take one team's players and look at `isActive`, so they work per team with no change (RF-133, RF-134).

Two new files in D2. Every function is pure, never throws for expected input and never mutates its arguments.

**`src/domain/other-team-players.ts`** (T015, T016):

```ts
/** RF-136: one group of the choice: a team and those of its players who can be added. */
export interface OtherTeamGroup {
  readonly team: Team;
  readonly players: readonly Player[];
}
/**
 * RF-135, RF-136: the players of the other teams who are not in `teamId`, grouped by team. Groups are
 * sorted as the list of teams (`compareTeams`, RF-073) and players as RF-016 (`comparePlayers`); a team
 * with nobody to add has no group; a player who is in two other teams is in both groups; deactivated
 * players are listed (D135); a player who is in `teamId`, active or deactivated there, is never listed.
 * No group means «Añadir de otro equipo» is not shown (D133).
 */
export function otherTeamGroups(
  teamId: TeamId,
  teams: readonly Team[],
  teamPlayers: readonly Player[],
): readonly OtherTeamGroup[];
/** RF-144: the teams other than `teamId` that the player is in, sorted as the list of teams. */
export function alsoInTeams(
  playerId: PlayerId,
  teamId: TeamId,
  teams: readonly Team[],
  teamPlayers: readonly Pick<Player, "id" | "teamId">[],
): readonly Team[];
```

- `teamPlayers` is one `Player` per membership (what `listAllTeamPlayers` gives). Two separate players with the same name and number are two players, because they have two IDs (E-117, E-122).
- A membership whose team is not in `teams` is ignored (it cannot happen with the cascades, but it never throws).

**`src/domain/team-deletion.ts`** (T016):

```ts
/** RF-142, RF-143: what deleting a team deletes and keeps. */
export interface TeamDeletion {
  readonly deletedPlayers: number; // players of the team who are in no other team, deactivated included
  readonly keptPlayers: number; //    players of the team who are also in another team
  readonly matches: number;
}
export function teamDeletion(
  teamId: TeamId,
  teamPlayers: readonly Pick<Player, "id" | "teamId">[],
  matches: number,
): TeamDeletion;
```

The data layer's `deleteTeam` deletes exactly the players that `teamDeletion` counts as deleted, both by the same definition ("in no other team"); a state test of T020 checks on random data that the count shown is the count deleted. A team with no players gives `{ deletedPlayers: 0, keptPlayers: 0, matches }`, which the interface draws with the matches-only text (question 3).

### State

**D1.** Only `src/state/squad-player-actions.ts` changes (T008): it passes the open team's ID to `updatePlayer` and `setPlayerActive` of the data layer. `readTeamShare`, the new-match draft, the match session and the import keep their code; their tests prove it.

**D2, the open team (T019, `src/state/squad-team-memberships.ts`).** `SquadState` gains two read-only fields, filled by `openTeam` from one more read (`listTeams` and `listAllTeamPlayers`) and the two domain functions:

```ts
/** RF-144: the other teams of each player of the open team who is in another team; others are absent. */
readonly alsoIn: Readonly<Record<PlayerId, readonly Team[]>>;
/** RF-135: whether «Añadir de otro equipo» shows: another team has someone who is not in the open team. */
readonly canAddFromAnotherTeam: boolean;
```

`openTeam` runs on every focus of the team screen (`useOpenRouteTeam(..., "every-focus")`), so a player created in another team, a team deleted or imported, or players added, show the next time the team screen is shown (E-111 case 3). The team's own reads are as today, and their failure is the `notFound` of today. The extra read is optional: if it fails, the team still opens with its players, `alsoIn` is empty and `canAddFromAnotherTeam` is false (no button and no «También en» until the next focus that reads well). `addPlayer` in this team changes neither field (a new player is in this team only).

**D2, deleting (T020, `src/state/squad-team-deletion.ts`).** `teamContents(teamId)` returns `TeamDeletion | null`, from `listAllTeamPlayers`, `countTeamMatches` and `teamDeletion`; null when the team does not exist or a read fails, as today. `deleteTeam` does not change (the data layer keeps the shared players). So that this commit passes `typecheck`, `TeamDeleteActions` takes `() => TeamDeletion | null` in the same task and draws `deletedPlayers` in today's message, with no new text: while nobody is shared, every text is as today. `edit.tsx` does not change: it passes the store's function, whose type now matches.

**D2, adding (T021, `src/state/squad-add-from-another-team.ts`).** The squad store gains:

```ts
/** RF-137, RF-138: puts the chosen players into the open team, active; all or none. */
addFromAnotherTeam(playerIds: readonly PlayerId[]): SaveResult;
```

It reads first (the open team's players and every team's players), writes with `addMemberships`, then builds the new players list, `alsoIn` and `canAddFromAnotherTeam` in memory and publishes them once (RF-085, "read first, write last"). An empty list, a list with the same ID twice or no open team is `unchanged` and writes nothing; any throw is `saveFailed` and changes nothing in memory or on disk.

**D2, the choice store (T022, `src/state/add-from-another-team-store.ts`).** One per choice screen, made by `newAddFromAnotherTeam(teamId)` in `app-stores.ts`, as `newTeamImport` in spec 003:

```ts
export interface AddFromAnotherTeamState {
  readonly status: "loading" | "choosing" | "saved" | "notFound";
  readonly groups: readonly OtherTeamGroup[];
  readonly chosen: readonly PlayerId[]; //  in the order chosen; one entry per player
  readonly saveFailed: boolean; //          RF-138: the message after a failed «Añadir»
  load(): void; //                          on focus: reads the teams and the players of every team
  toggle(playerId: PlayerId): void; //      only while `choosing`: chosen ↔ not chosen, in every group at once
  confirm(): void; //                       only while `choosing` with something chosen; writes once
}
export function createAddFromAnotherTeam(
  db: AppDatabase,
  squad: SquadStore,
  teamId: TeamId,
): AddFromAnotherTeamStore;
```

- `load` reads `listTeams` and `listAllTeamPlayers` and asks `otherTeamGroups`; a throw gives `notFound` (RF-138, question 7). A team that does not exist gives `notFound`.
- `toggle` keys by player ID, so a player who is in two groups is chosen or not in both (D134 a, E-110). `chosen` is never written to the database and the store is never saved: leaving the screen or closing the app adds nothing (RF-138, E-114).
- `confirm` does nothing when `chosen` is empty (the button is disabled anyway, D134 b) or while a confirm is running (D141 c: a closure flag set before the write, as `team-import-store.ts` does). It calls the squad store's `addFromAnotherTeam(chosen)`: `saved` gives `status: "saved"` (the screen goes back, D141 a); `saveFailed` keeps `choosing` and `chosen` as they were and sets `saveFailed: true` (D141 b); the next `confirm` clears it first (RF-138, question 7). A player who vanished or is already in the team makes the whole write fail, which is the same `saveFailed` (D141 d).

### Interface and navigation

**Team screen (T025).** `TeamSectionHeader` of `src/ui/team-sections.tsx` gains an optional `onAddFromAnotherTeam?: () => void`. When it is given and the section is «Jugadores», the header shows, after the title, a text button `team.addFromAnotherTeam` («Añadir de otro equipo»), at least 44 × 44 points, `accessibilityRole="button"`. The team screen passes it only while `canAddFromAnotherTeam` is true, with a ref that stops a double press from opening two choice screens (the guard of «Compartir equipo», lifted on focus). The header looks the same whether the team has players or none (E-111). «Nuevo jugador», «Nuevo partido» and «Compartir equipo» do not move.

**Choice screen (T023, T024), route `src/app/teams/[teamId]/add-from-another-team.tsx`.** A normal stack screen (header Back, iOS swipe-back and Android Back close it with nothing added, E-114), title `addFromAnotherTeam.title` («Jugadores de otros equipos») from the `optionsTable` of `src/app/_layout.tsx`. It opens the team with `useOpenRouteTeam(id, store, "if-another")`, as the player screen, owns one store from `newAddFromAnotherTeam(id)` (created once with `useState`) and calls `load` from `useFocusEffect`.

- `OtherTeamPlayerList` (`src/ui/other-team-player-list.tsx`, T023): a `SectionList` with one section per group; the header is the team's name with `accessibilityRole="header"`; each row shows the number and the name, has `accessibilityRole="checkbox"` and `accessibilityState={{ checked }}`, its label being the number and the name (read with the state by VoiceOver and TalkBack), a check mark drawn with `SymbolView` of `expo-symbols` (already in the app: `checkmark.square.fill` and `square` on iOS, `check_box` and `check_box_outline_blank` on Android) and not only a colour, and at least 44 points of height, as the team's list (D143). The same player in two groups has two rows with two keys (`teamId-playerId`) and one state. `SymbolView` is imported today only in `src/app/teams/[teamId]/index.tsx`; `eslint.config.js` lets `src/ui/` import any package except `expo-sqlite` and `drizzle-orm` (checked on 2026-12-26), and the layers table says nothing against it, so `src/ui/` may use it; T023 confirms it with `npm run lint`.
- Under the list, the full-width primary button `addFromAnotherTeam.confirm` («Añadir»), disabled with `accessibilityState={{ disabled: true }}` while nothing is chosen (D134 b, D143), and `SaveErrorBanner` (`error.saveFailed`) while `saveFailed` (E-113).
- `saved`: `router.back()` to the team screen, which reopens the team on focus and shows the new players sorted (D141 a, E-101). `notFound`: `NotFound`. `loading`: nothing.
- No other texts: the group headers are team names, the rows numbers and names.

**Player's screen (T026, `src/app/teams/[teamId]/players/[playerId].tsx`).** With `alsoIn[playerId]` not empty, `PlayerTeamsNote` (`src/ui/player-teams-note.tsx`) shows `player.alsoIn` («También en: {{teams}}», the names joined with ", " in the order given) above the fields and `player.sharedEditNote` under them (RF-144, E-126); a player who is only in this team sees neither. «Guardar» asks nothing more. `PlayerActions` gains `shared: boolean`; when true the deactivation message is `confirm.deactivatePlayer.message`, one space, and `confirm.deactivatePlayer.onlyThisTeam` (E-127). There is still no action to remove or delete a player (RF-141, E-125). `PlayerForm` gets a `header` slot for the first text if its `children` slot (under the fields, where `PlayerActions` already goes) is not enough; the Implementer chooses and records it.

**Team deletion (T027, `src/ui/team-delete-actions.tsx`).** `readContents` returns `TeamDeletion | null` (since T020). The message is `confirm.deleteTeam.message` (players to delete and matches, with the plurals of RF-015) when `deletedPlayers > 0`, and `confirm.deleteTeam.messageNoPlayers` (matches only) when it is 0, including a team with no players at all, which reads «Se borrarán también sus 0 partidos. No se puede deshacer.» (question 3, RF-143, E-121); when `keptPlayers > 0`, one space and `confirm.deleteTeam.sharedPlayers` follow (E-120, E-121). Which text to show is drawing, not a rule: the counts come from the domain.

**Links.** `+native-intent.ts` is unchanged: a link can start the app on the choice screen as on any team screen, and nothing is written there before «Añadir» (Security checks it in T031).

**Texts (`src/i18n/es.json`).** Exactly the spec's table: `team.addFromAnotherTeam` (T025), `addFromAnotherTeam.title` and `addFromAnotherTeam.confirm` (T024), `player.alsoIn` and `player.sharedEditNote` (T026), `confirm.deactivatePlayer.onlyThisTeam` (T026), `confirm.deleteTeam.sharedPlayers` and `confirm.deleteTeam.messageNoPlayers` (T027); existing `error.saveFailed` (T024) and `notFound.message`, through the existing `NotFound` component (T024).

### What the sources say (read on 2026-12-26)

`docs.expo.dev` and `sqlite.org` could not be reached from the planning session. The Implementer reads the SDK 58 pages they need (`https://docs.expo.dev/versions/v58.0.0/`, `llms.txt`) before T002, T023 and T024 and writes in the commit body what they say (rule 10 of `tasks.md`).

- `drizzle-orm`, `src/sqlite-core/dialect.ts` on the `main` branch of GitHub: `SQLiteSyncDialect.migrate` runs `BEGIN`, every pending migration and the journal insert, then `COMMIT`, and `ROLLBACK` on a throw; the async dialect wraps them in `session.transaction`. The installed version is `^0.45.4`: the Implementer confirms it in `node_modules/drizzle-orm/sqlite-core/dialect.js` in T002.
- Expo SDK 58 docs of `expo-sqlite` (the `sdk-58` branch of the Expo repository, `docs/pages/versions/v58.0.0/sdk/sqlite.mdx`): PRAGMA statements such as `PRAGMA foreign_keys = ON` and `PRAGMA journal_mode = WAL` are run with `exec`; nothing about migrations beyond drizzle-kit generating them.
- SQLite, from its documentation (not opened in this session, proved by T002): `PRAGMA foreign_keys` is a no-op inside a transaction; `DROP TABLE` with foreign keys on first deletes every row, and that delete runs the `ON DELETE` actions of the child tables; SQLite's "other kinds of table schema changes" procedure turns foreign keys off before the transaction and runs `PRAGMA foreign_key_check` before the commit.
- drizzle-kit `generate --custom`: writes an empty `.sql` file with a header comment, its journal entry and a snapshot equal in tables to the previous one (to be confirmed on the installed `^0.31.11` in T004).

## New dependencies

None. `expo-symbols`, already in the app, draws the check marks; Drizzle, `expo-sqlite`, drizzle-kit and `better-sqlite3` are already there. The SHA-256 of the frozen list uses `node:crypto` in a test.

## Security

The Security role audits D1 (data, a migration, the way the database opens) in T012, before the device test, and D2 (data, a new route, navigation) in T031, before its device test. ADR-011 adds to `docs/security.md` the item of its decision 4. For this spec also:

- [ ] D1: every row of `teams`, `players` (name and number), `matches`, `call_up_entries` and `marks` of a real-shaped database is the same after the upgrade, `PRAGMA foreign_key_check` is empty, and foreign keys are on in the open app.
- [ ] D1: a team deletion leaves no player row without a membership (no child's name stays after the coach deletes the team), and never deletes a player who is in another team or their call-up entries in that team's matches.
- [ ] D1: the frozen list and the data-migration test are green, and the data migration holds only its `INSERT … SELECT`.
- [ ] D2: the choice screen writes only from «Añadir», once, in one transaction; opening it from a link writes nothing.
- [ ] D2: a team's QR code still carries only that team's players, with their state in it, and nothing about their other teams (RF-146).

## Risks

| Risk                                                                                                                                                                                   | Likelihood             | Mitigation                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The rebuild of `players` deletes every call-up entry and mark through the cascades, because the migrator's transaction ignores `PRAGMA foreign_keys=OFF`.                              | Certain if not handled | Foreign keys off before the migrator and on after, in the app and in `migrateTestDatabase` itself (T002, ADR-011); a test with a toy schema shows the loss with foreign keys on and none with them off (T002); the upgrade tests compare every row of every table and run `foreign_key_check` (T006, T009, T010), also through `openAppDatabase`; a negative control shows the loss (T010); the upgrade on the simulator and the emulator (T011), the review (T012), and only then the iPhone (T013). |
| drizzle-kit generates something else for 0003 (for example `ALTER TABLE … DROP COLUMN`, which SQLite refuses for a column in a foreign key).                                           | Medium                 | The Implementer reads the SQL and records it; the upgrade tests fail on any migration that throws or changes data; a different but correct rebuild is accepted and recorded in "Deviations".                                                                                                                                                                                                                                                                                                          |
| A committed migration is edited later, or a data migration grows a schema statement.                                                                                                   | Low                    | The frozen list and the data-migration test (T004), with negative controls on scratch copies.                                                                                                                                                                                                                                                                                                                                                                                                         |
| A real device holds data the fixtures do not have (rows written by older builds, odd text).                                                                                            | Low                    | The fixtures are built from what the app's forms and import can write, plus a fast-check property on random rows (T010); the simulator and emulator upgrade from the build of `main` (T011); if the migration throws on a device, the transaction rolls back and the app shows «Reintentar», with nothing deleted (RF-145, RF-085).                                                                                                                                                                   |
| No backup and no way back: an older build cannot open the migrated database.                                                                                                           | Low                    | Fernando chose no copy (question 4, option B) knowing it; the review runs before the install (T012 before T013); never install an older build over D1 (in "To check it" and `summary.md`).                                                                                                                                                                                                                                                                                                            |
| Tests of closed specs change: the schema tests of spec 001, the fixtures that insert players with `team_id`, the migration counts, and the empty team's deletion message (question 3). | Certain                | Each test is named in its task with the assertion that replaces it, equal or stronger; the tests that read the schema change before the schema does (T003); Codex reviews them (constitution 18).                                                                                                                                                                                                                                                                                                     |
| A commit does not pass `typecheck` because a type changes before its users (P-02).                                                                                                     | Medium                 | Each task lists every file whose types follow its change (T008 the callers of the data functions, T009 the fixtures that name the old columns, T020 `TeamDeleteActions`).                                                                                                                                                                                                                                                                                                                             |
| A player chosen in two groups is sent twice and the primary key refuses the whole addition.                                                                                            | Low                    | The store keys the choice by player ID; `addFromAnotherTeam` treats a repeated ID as `unchanged`; tests in T021 and T022.                                                                                                                                                                                                                                                                                                                                                                             |
| The QR code of an unchanged team changes after the update.                                                                                                                             | Low                    | Order by player ID, as today; frozen codes made by today's app compared after the upgrade from T005 to T010.                                                                                                                                                                                                                                                                                                                                                                                          |
| The team screen reads every team's players on each focus.                                                                                                                              | Low                    | Tens of rows in one query; measured on the iPhone in T032; a failure of that read leaves the team screen working (T019).                                                                                                                                                                                                                                                                                                                                                                              |
| The iPad cannot be signed again for the device tests.                                                                                                                                  | Certain                | The iPhone alone (question 5), recorded in `summary.md`; reading a code on another real device is not checked.                                                                                                                                                                                                                                                                                                                                                                                        |
| Two deliveries take more of Fernando's time (two device tests, two reviews).                                                                                                           | Certain                | D1's device test is short (nothing new to try: T013's list); accepted with question 1.                                                                                                                                                                                                                                                                                                                                                                                                                |
| Mutation testing slows every local run of D2 (the domain changes).                                                                                                                     | Certain                | `STRYKER_INCREMENTAL=1`; full runs in T015, T016, T033 and in tasks that change `tests/support/`.                                                                                                                                                                                                                                                                                                                                                                                                     |

## Test strategy

- **Migration (D1):** `tests/support/pre-004-database.ts` writes, on any database at the first schema (migration 0000 only), real-shaped data with parameterised raw SQL (never the schema objects, so it still compiles after T009): four teams (one empty, one with no matches, one imported), about 40 players with accents and «00», deactivated players, two separate Juan 7 in two teams (E-122), a team deleted earlier (gaps in the IDs), matches with call-ups whose snapshot differs from the player's current name and number (RF-019), starters and subs, overtimes and results. The database at the first schema comes from `createTestDatabaseAtFirstSchema()` (`tests/support/test-database.ts`, migrating a temporary copy of the folder whose journal keeps entry 0) or, for the app's path, from a first launch with `BUNDLE_AT_FIRST_SCHEMA` (`tests/data/database-fixtures.ts`, the real bundle cut to entry 0) and the `expo-sqlite` double, followed by a second launch with the real bundle, so `openAppDatabase` runs the upgrade as the device does and moving its pragmas back fails an upgrade test, not only the statement-order test. Each upgrade test compares every row of every table before and after (`players` by `id`, `name` and `number`, so the same test holds from T006 to T009), the memberships against the old `team_id` and `is_active`, `foreign_key_check`, foreign keys on afterwards, and the codes of the teams against the frozen ones. A fast-check property does the same on random old databases (T010). A negative control runs the same upgrade with `migrateWithForeignKeysOn` and shows the lost call-up entries, so the test would see the danger (T010). A migration that throws halfway leaves the old database as it was (no table of spec 004, every row as before) and `initializeDatabase` rejects, which the start-up of spec 001 shows as `db.openFailed` with «Reintentar» (RF-085, its tests in `tests/support/database-start-harness.ts`); a retry with the real bundle migrates (T010).
- **Data:** the real in-memory database; shared players are made with `addMemberships` in D2, or with a fixture that inserts a membership in D1.
- **State:** real stores on the in-memory database, two stores on the same database to prove what was saved, spies that make the reads and the write throw (rule 2 of `tasks.md`); for E-103–E-109 and E-124, the squad store, the new-match draft and the match session with a player in two teams (T018).
- **Domain (D2):** `it.each` tables for E-102, E-110–E-112, E-117–E-122, E-126 and E-127, and fast-check properties: a group never holds a player of the team, active or deactivated there, every player of another team who is not in it is in the group of each of their other teams, groups and players are sorted, `alsoInTeams` never holds the team itself, `deletedPlayers + keptPlayers` equals the team's players. Coverage ≥ 90 %, Stryker ≥ 80 %.
- **Interface (D2):** React Native Testing Library through `renderRouter` with real stores, the back handler double of spec 002 for Android Back, at 375 × 667, 667 × 375, 1024 × 768 and 768 × 1024; the accessibility props of every row and of «Añadir».
- **Maestro:** `e2e/004-upgrade-seed.yaml` and `e2e/004-upgrade-check.yaml` (D1, T011), and `e2e/004-add-from-another-team.yaml`, `e2e/004-shared-player.yaml` and `e2e/004-delete-shared-team.yaml` (D2, T029), on Release builds of the iPhone 17 simulator and the Android phone emulator, each with a static Jest test in `tests/e2e/`.
- **By hand (T013, T032):** what only a real device shows: Fernando's own data after the update, and VoiceOver on the choice. Only the iPhone (question 5).

## ADR

[ADR-011](../../docs/decisions/ADR-011-players-in-several-teams.md), proposed: the glossary rows of D139 (three changed, five new), data migrations made with `npm run db:generate:custom` and holding only `INSERT` and `UPDATE`, the frozen list and the data-migration test that check it, migrations run with foreign keys off (and why the app runs no `foreign_key_check`), the Prettier sentence, and one audit item in `docs/security.md`. It is accepted in the approval commit, with the spec and this plan, and applied in T001, before any code. ADR-004 changes only its counters (T001, covered by Fernando's approval, P-13).

## Response to the phase 4 analysis

`review.md`, first pass of 2026-12-26. Every finding is fixed; none is left as pending. The tasks were renumbered:

| Old  | New              | Old  | New            |
| ---- | ---------------- | ---- | -------------- |
| T001 | T001             | T013 | T020           |
| T002 | T002, T005       | T014 | T021           |
| T003 | T003, T004, T006 | T015 | T022           |
| T004 | T007, T008       | T016 | T023           |
| T005 | T009, T010       | T017 | T024           |
| T006 | T011             | T018 | T025           |
| T007 | T013             | T019 | T026           |
| T008 | T012, T014       | T020 | T027           |
| T009 | T015             | T021 | T028           |
| T010 | T016             | T022 | T029           |
| T011 | T017, T018       | —    | T030 (version) |
| T012 | T019             | T023 | T032           |
|      |                  | T024 | T031, T033     |

- **P-01 (review before the real data).** Fernando answered yes (2026-12-26). D1 now ends T012 (full verification, Codex and Security, no blocking finding open) → T013 (device test, which starts only after T012) → T014 (`summary.md` and the PR). D2 follows the same order (T031 → T032 → T033), as `AGENTS.md` puts phase 8 before phase 9. Question 4 stays option B, no copy, with the review first ("Pending", principles 3 and 5 of the constitution check).
- **P-02 (`typecheck` in T013).** Now T020: `TeamDeleteActions` takes `TeamDeletion | null` in the same commit and draws `deletedPlayers` in today's message, with no new text; `edit.tsx` compiles unchanged and is listed as read. The same check was done for every task: T008 lists the callers of the changed data signatures, T009 the fixtures and tests that name the old columns ("State", "Risks", `tasks.md`).
- **P-03 (E-110 order).** Spec E-110 now reads «Cadete B» with Juan 7 and Eva 10; T015 copies it.
- **P-04 (tests of closed specs).** Each task names every test of specs 001–003 that changes and its replacement: T002 the pragma-order test of `database.test.ts`; T003 the SQL-text tests of `migration-sql.test.ts`, the counts of applied migrations of `database.test.ts`, `database.devtools.test.ts` and `database-ready.test.ts`, and the bundles of `database-fixtures.ts`; T006 the five-table lists; T007 and T008 the fixtures and the data-function call sites; T009 `schema.cascades.test.ts`, the `players` columns of `migration-sql.test.ts`, the raw inserts of `database.test.ts` and `test-database.test.ts`, `rowsOfTeam`, `addPlayer` and the failure trigger of `player-repository.active.test.ts`. "Keeps every assertion" (old T003) and "players has three columns" (old T005) no longer contradict: T006 keeps every assertion and T009 replaces the two column rows and the cascade row of `players.team_id` with an exact column set and the two foreign keys of `memberships`.
- **P-05 (empty team's message).** Fernando chose the new text (question 3). The spec has it in RF-143, in E-121 (the team «Vacío», with no match and with one) and in "Changes to spec 001" (RF-015); T027's "Done when" has the exact texts and names the two rows of `tests/app/edit-team.delete.test.tsx` that change.
- **P-06 (bounded data migrations).** T004 adds the frozen list (tag, time and SHA-256 of every committed migration, updated only by adding a line) and the data-migration test (data migrations found by their unchanged snapshot, the marker only in them, only `INSERT` and `UPDATE`), each with negative controls on scratch copies; ADR-011 decision 2 describes both ("Design", "Migration guards").
- **P-07 (helpers that change meaning).** `migrateTestDatabase` turns foreign keys off itself and restores the state it found; the negative control has its own helper, `migrateWithForeignKeysOn` (T002). The guard of the frozen codes upgrades the fixture with every migration that exists before it reads, so it holds from T005 to T010 with no change, also when T008 joins `memberships`. The upgrade tests also run through `openAppDatabase` with two launches of the `expo-sqlite` double (T005, T006, T010).
- **P-08 (files).** Both "Files" lists are complete (`edit.tsx` as read and unchanged, `team-repository.ts` in D2, `player-form.tsx`, every fixture and test file); `SymbolView` in `src/ui/` was checked against `eslint.config.js` and is allowed (T023 confirms it with lint).
- **P-09 (no `foreign_key_check` at run time).** The true reason is written in "Data" and in ADR-011 decision 3: after the migrator's `COMMIT` it could only tell, and inside a migration it would break the data-migration rule; Fernando's data is checked by his eyes in T013, after the same upgrade on simulator and emulator.
- **P-10 (a failed extra read).** `openTeam` keeps the team open with empty `alsoIn` and no button when the read of every team's players fails ("State"; T019's "Done when").
- **P-11 (task size).** Old T004 is split into writes (T007) and reads (T008); old T005 into the contraction with `deleteTeam` (T009) and the property, negative control, halfway failure and IDs (T010); old T002 into foreign keys (T002) and fixtures (T005); old T003 into the schema tests (T003), the guards (T004) and the expansion (T006); old T011 into the data function (T017) and the state tests of a shared player (T018).
- **P-12 (coverage).** E-122 is in T015 (two separate Juan 7 are two players of the choice in «Infantil B»); a player deactivated in this team is never listed, named in T015's "Done when" and in its property.
- **P-13 (ADR-004's counters).** Fernando's approval covers them (2026-12-26); T001 sets RF-148, E-128 and D146, and the approval commit says so ("Deliveries").
- **P-14 (Prettier sentence).** ADR-011 decision 3 changes the sentence of `docs/architecture.md` and T001 applies it, with the comment of `.prettierignore`.
- **P-15 (wording).** E-101 now cites "(D135)". The labels "D134 a" and "D134 b" stay: they name a part of an answered doubt, not a proposal.
- **The order of a code (first pass, "Checks done", RF-146).** One sentence in the spec's "Changes to spec 003" (RF-114: players in the order of their IDs), which T028 carries into the dated note of spec 003.

## Response to the second pass

`review.md`, "Second pass (phase 4)", 2026-12-26: no blocking finding. N-01 to N-07 are fixed; N-08 is for the orchestrator, who repeats in the approval request "no copy of the data; the review of D1 before your iPhone", together with the T018 exception (rule 14), the RF-114 sentence on the order of a code, and that the approval covers ADR-004's counters.

- **N-01 (tests still unnamed).** T008 names `team-repository.delete.test.ts`, "deleting a team removes it, its players, matches, call-up entries and marks" (its literal gains `memberships: []`), and says what each row of `rowsOfTeam(...).players` holds (`id`, `teamId`, `name`, `number`, `isActive`, the last two from the membership), so its readers keep their assertions through T009. T020 names the three other tests of that file that call `countTeamContents`, with the same replacement as the six of "counting what a team holds".
- **N-02 (T018).** The exception is rule 14 of `tasks.md`, with the Reviewer's four conditions: T018 only and said in the approval request; the Implementer, not the Test designer, applies and reverts the fault, and the commit holds tests only; the commit body names each fault and its red output, and a test that stays green with its fault is rewritten or removed; a real failure is a D1 bug, fixed in T018 and recorded as a finding for T031. T018 points to the rule.
- **N-03 (T004's fallback).** If drizzle-kit's custom snapshot is not as expected, ADR-011 decision 2 is amended in the same commit as the Deviation, with Fernando's approval, and the negative control "a generated migration with the marker" is dropped. The first migration is never a data migration, and `db:generate:custom` runs with no schema change pending ("Migration guards", T004, T006, ADR-011 decision 2).
- **N-04 (a fix after Maestro or the review).** Rule 13: a fix after T011 or T029 that touches `src/` or a migration repeats that Maestro task, and the device test installs a Release build of the commit that passed T012 or T031.
- **N-05 (titles that count tables).** Rule 4 allows a count in a test's name to change with its assertion, IDs unchanged, said in the commit body; T006 names the four titles, `FIVE_TABLES` becomes `SIX_TABLES`, and the comment of `schema.ts` says six.
- **N-06 (size of T009 and T002).** Each says in "Pending" how it is split if it is found over three hours before phase 6: T002 by moving the toy-schema proof and its helper to the next task; T009 by moving `team-repository.shared.test.ts` to the next task, under rule 14 extended by the same Deviation. Either split needs Fernando's approval in "Deviations".
- **N-07 (a team that no longer exists).** RF-138 says "or the team no longer exists" next to the failed read; T022 and T024 already test it as `notFound`.

## Deviations

| Date       | What changes from the plan                       | Reason                                      | Approved by                                   |
| ---------- | ------------------------------------------------ | ------------------------------------------- | --------------------------------------------- |
| 2026-12-26 | 1. Rule 14 extended to T003, T004, T005 and T010 | Test-only tasks may pass at their first run | Fernando, 2026-12-26, chat: «Acepto las tres» |
| 2026-12-26 | 2. T009 split: T009b, a new task after it        | Over three hours (review N-06)              | Fernando, 2026-12-26, chat: «Acepto las tres» |
| 2026-12-26 | 3. How T013 tells «as before»                    | No copy of the data (question 4)            | Fernando, 2026-12-26, chat: «Acepto las tres» |
| 2026-12-26 | 4. Files added to six tasks and to the plan      | Gaps found in phase 5 (rules 4 and 5)       | Orchestrator, 2026-12-26; not Fernando        |
| 2026-12-26 | 5. Three readings of the plan confirmed          | Questions of the Test designer              | Orchestrator, 2026-12-26; not Fernando        |
| 2026-12-26 | 6. How to run `verify.sh` in cloud sessions      | Expo Doctor's fetch ignores the proxy       | Orchestrator, 2026-12-26; not Fernando        |

1. **Rule 14 extended (decision 1).** T003, T004, T005 and T010 write tests of code or data that already exist, so their tests may pass at their first run, which rule 14 of `tasks.md` allowed only for T018. Each of their tests is proven able to fail by a negative control: a scratch copy broken on purpose (a database with a column less, an edited migration, a literal changed by one character, a migration run with foreign keys on) that turns it red. The copy is never committed, and the commit body names each control and its red output. T018 keeps its own four conditions. Written in rule 14 of `tasks.md` and in the "Layer and files" and "Pending" of the four tasks.
2. **T009 split (decision 2, review N-06).** The Test designer estimated T009 over three hours. As T009's "Pending" foresaw, `src/data/team-repository.shared.test.ts` (a player who is in another team survives a team deletion, E-118 and E-119, and the failure of each delete and of the read before them) moves with its scenarios, T009's S5–S11, S14 and S15, to a new task, T009b, right after T009 and before T010. T009 keeps the schema, migration 0003, `deleteTeam` and the named tests of spec 001, and still starts red (the exact columns of `players`, and its property S12, which today's cascade from `players.team_id` fails). The ID: approved tasks are not renumbered and the order of the IDs is the order of work, so the next free number, T034, would come after the close of D2; a letter after T009 keeps both, and a commit `T009b RF-142: …` still starts with the ID of its work. T009b's tests meet code that exists, so rule 14 covers it too, with T018's conditions 2, 3 and 4 (the Implementer applies a fault in `deleteTeam` and reverts it, the commit holds tests only, and a real failure is a bug of T009, recorded for T012). D1 now has 15 tasks, T001–T014 and T009b, and the spec 34.
3. **T013's comparison (decision 3).** There is no copy of the data (question 4, option B). Before installing D1, with the old build, Fernando writes down by hand counts only, with no names and no screenshots (principle 5): the number of teams, the players of each team, the matches, and the marks of two or three matches. After installing he counts the same things again and every count must match. `review.md` gets the counts, never a name.
4. **Files added in phase 5.** "Layer and files" now names the tests that the Test designer found would change, or would be needed, and that this plan did not list; each changed test has its equal or stronger assertion (rule 4 of `tasks.md`). T003: new `tests/data/database-fixtures.test.ts`. T005: new `tests/data/pre-004-fixtures.test.ts`. T006: new `src/data/schema.memberships.test.ts`; the table lists or counts of two tests of `src/data/schema.checks.test.ts` and one each of `src/data/database.devtools.test.ts`, `tests/support/mock-database.test.ts` (so T006 makes the full Stryker run of rule 1), `src/data/team-import-repository.test.ts` and `tests/data/migration-sql.test.ts`. T007: new `tests/data/membership-helpers.test.ts` and `src/state/squad-store.memberships-write.failures.test.ts`. T008: new `src/state/squad-player-actions.memberships.test.ts`, and the "five tables" title of "nothing of another team changes, row by row" in `src/data/team-repository.delete.test.ts`. T009: two tests of `schema.checks.test.ts` that read `players.isActive`, "deleting a team leaves every row of the other team" of `src/data/schema.cascades.test.ts`, "saves one team with its 11 players…" of `team-import-repository.test.ts`, the other "five tables" title of `team-repository.delete.test.ts`, and the `Table` type of `tests/data/team-delete-fixtures.ts`. These files join "Files of D1" above. No behaviour, requirement or decision changes.
5. **Readings confirmed.** (a) In T004, a migration's snapshot has "the same tables" as the one before it when the whole `tables` object is equal, columns, keys and indexes included, not only the table names. (b) T010's negative control also shows that, with foreign keys on, the `DROP TABLE players` of 0003 deletes the `memberships` that 0002 copied. (c) `migrateTestDatabase` restores the foreign-key state it found even when the migration throws (T002; its entry in `tasks.md` is not edited here).
6. **`verify.sh` in cloud sessions:** run it as `NODE_USE_ENV_PROXY=1 PATH=$HOME/.local/bin:$PATH scripts/verify.sh`, because Expo Doctor's fetch otherwise ignores the HTTPS proxy.
