# Plan · 004 Players in several teams

- **Spec:** [spec.md](spec.md) (RF-131–RF-147, E-101–E-127, D130–D145)
- **Level:** Large
- **Status:** Draft <!-- Draft | Approved -->
- **Approved by:** —
- **ADR:** [ADR-011](../../docs/decisions/ADR-011-players-in-several-teams.md) (Proposed): the glossary terms of D139, data migrations, and migrations run with foreign keys off. It is accepted with the spec and this plan, in one answer (see "Deliveries").
- **Deliveries:** two, D1 and D2, after a documentation-only PR (ADR-004; see "Deliveries"). Fernando decides whether to split.

Task IDs are per spec, as ADR-004 says (task IDs "stay per spec", confirmed by Fernando on 2026-12-03 in ADR-008): T001–T024 here are tasks of spec 004. The RF, E and D IDs are the global ones. The order of the IDs is the order of work.

## Explanation before running

- **What:** today a player belongs to the one team where the coach created them. After this spec, the coach can put a player who already exists into a second or third team with a new button, «Añadir de otro equipo», in the «Jugadores» header of the team's screen. It is the same player everywhere (one name, one number), but each team keeps its own «Desactivado» state, its own matches and its own warnings. Deleting a team no longer deletes the players who are also in another team. The work comes in two parts: first the database changes shape under the existing app with nothing visible to the coach (D1), then the new button, screen and texts arrive (D2).
- **How:** 24 tasks, one commit each.
  1. **Documents (T001).** ADR-011 is written into the glossary, the conventions and the commands; the counter of ADR-004 moves on; the spec goes to "In progress".
  2. **D1, the database (T002–T008).** The app learns to run migrations with foreign keys off (T002). Then the change of shape is done in three steps, a pattern called "expand, migrate, contract": a new table `memberships` is added and filled with one row per existing player, copied from `players` (T003); every read and write of the app goes through it (T004); and the two old columns of `players`, `team_id` and `is_active`, are removed, while deleting a team starts deleting only the players left in no team (T005). Two Maestro flows check an update from the current app on the simulator and the emulator (T006), Fernando installs D1 over his real data on his iPhone (T007), and D1 closes with its review and PR (T008).
  3. **D2, the feature (T009–T024).** The rules as pure functions: which players of other teams can be added, grouped by team (T009); a player's other teams, and what deleting a team deletes (T010). The data function that adds players to a team in one transaction (T011). The state: the open team knows its players' other teams and whether the button shows (T012); the deletion counts (T013); the squad action that adds (T014) and a small store for the choice screen (T015). The screens: the grouped list read as checkboxes (T016), the screen «Jugadores de otros equipos» (T017), the button in the «Jugadores» header (T018), «También en» and the two notes on the player's screen (T019), the new deletion message (T020). Dated notes in specs 001 and 003 (T021), Maestro (T022), the device test (T023) and the close (T024).
  - **Files.** D1: `src/data/schema.ts`, three new migrations in `src/data/migrations/` (two generated, one data migration), `src/data/database.ts`, `src/data/player-repository.ts`, `src/data/team-repository.ts`, `src/data/team-import-repository.ts`, `src/data/call-up-repository.ts`, `src/state/squad-player-actions.ts`, `package.json` (one script), `tests/support/test-database.ts`, new fixtures in `tests/support/`, the schema tests in `tests/data/`, new flows `e2e/004-upgrade-*.yaml`. D2: new `src/domain/other-team-players.ts`, `src/domain/team-deletion.ts`, `src/data/membership-repository.ts`, `src/state/squad-team-memberships.ts`, `src/state/squad-add-from-another-team.ts`, `src/state/add-from-another-team-store.ts`, `src/ui/other-team-player-list.tsx`, `src/ui/player-teams-note.tsx`, the route `src/app/teams/[teamId]/add-from-another-team.tsx`; changed `src/state/squad-store.ts`, `src/state/squad-team-deletion.ts`, `src/state/app-stores.ts`, `src/ui/team-sections.tsx`, `src/ui/player-actions.tsx`, `src/ui/team-delete-actions.tsx`, `src/app/teams/[teamId]/index.tsx`, `src/app/teams/[teamId]/players/[playerId].tsx`, `src/app/_layout.tsx`, `src/i18n/es.json`; dated notes in `specs/001-planificador-v1/spec.md` and `specs/003-share-team-qr/spec.md`; flows `e2e/004-*.yaml`.
- **Why:**
  - **A table of memberships.** A player who is in two teams needs two active states, one per team, and one name and number. So name and number stay in `players`, and "this player is in this team, active or not" becomes a row of `memberships`, with the team and the player as its key, so a player can be at most once in a team (RF-131). Deleting a team deletes its memberships through the cascade, and the data layer then deletes the players left with no membership (RF-142). Discarded: keeping `players.team_id` as the "home team" (the column would say something false, see ADR-011), and copying the player into each team (that is today's RF-020, which the spec replaces).
  - **Expand, migrate, contract.** Changing the shape of a table that holds real data is safest in steps that each leave a working app: first add the new table and fill it (expand), then make the code use it (migrate), then remove what is no longer used (contract). Each step is one task with its own tests, and the three migrations run on the coach's device together, in one transaction, so the device never sees a half-done state.
  - **Foreign keys off while migrating (ADR-011).** To remove a column SQLite rebuilds the table, and dropping the old `players` with foreign keys on would delete, through the cascades, every call-up entry and mark of every saved match. The pragma that drizzle-kit writes into the migration does nothing inside the migrator's transaction, so the app has to turn foreign keys off before the migrator starts, and on again after it. A test proves the danger first (T002), before the real migration exists.
  - **One data migration written by hand (ADR-011).** drizzle-kit cannot know that every player must get a membership with their old team and state; one `INSERT … SELECT` statement does it, inside a migration that drizzle-kit creates empty. That needs Fernando's approval, because `AGENTS.md` says migrations are never written by hand.
  - **Nothing visible changes in D1.** All the existing reads keep their contract: `listPlayers(db, teamId)` still returns the team's players with `teamId` and `isActive`, now taken from the membership. So the state, the screens and the domain of specs 001–003 do not change in D1, and their tests prove that nothing broke.
  - **Two deliveries.** The migration is the one part that cannot be undone on a coach's device (there is no backup, by principle 5, and no way back to an older build). D1 puts it in front of Codex, Security and Fernando's real data on its own, with a small diff and with every old test as a safety net, before the feature is built on it. D2 is the feature, which is useless without D1 and can be changed after D1 if Fernando wants (AGENTS.md, "Deliveries"). The cost: two PRs, two reviews and two device tests. Discarded: one delivery (a review of the migration lost inside a large diff, and Fernando's data meeting the migration only at the very end), and a split by layers with the domain and state in D1 (the domain rules of the feature would reach `main` with nothing that uses them, against principle 6).
  - **The rules live in the domain.** Who can be added (and how they are grouped and sorted), a player's other teams, and what deleting a team deletes are pure functions in `src/domain/` (constitution 16). The rules that already exist do not change: the repeated-number warning and the call-ups take the players of one team, and those players now carry the state of that team (RF-133, RF-134). The data layer keeps one invariant, "no player without a team", by deleting in the same transaction the players that a team deletion leaves with no membership.
  - **The QR code does not change.** A team's code lists its players in the order the database gives them, which spec 003 never wrote down: by player ID. This plan fixes that order: by player ID, ascending. It keeps the code of every unchanged team byte for byte as before (RF-146), which sorting them as RF-016 would not (a team whose players were not created in number order would get another code). A frozen code made by today's app is compared after the update (T002, T005).
  - **A small store for the choice screen.** The players chosen live in a store made for that screen only, like the import screen of spec 003, so leaving the screen or closing the app adds nothing (RF-138), and the screen only draws what the store says.
- **To learn:**
  - **SQLite and Drizzle:** foreign keys and `ON DELETE CASCADE`; why `PRAGMA foreign_keys` is set outside a transaction; how SQLite removes a column by rebuilding the table (`CREATE TABLE __new_players`, `INSERT … SELECT`, `DROP TABLE`, `ALTER TABLE … RENAME`); a composite primary key (`primaryKey({ columns: [...] })`); joins with `innerJoin`; `notExists` and a subquery to delete the players with no team; nested transactions (`db.transaction` inside another becomes a savepoint); migrations as a journal that runs only what is new.
  - **TypeScript:** `Pick<Player, "id" | "teamId">` to ask a function for only what it uses; `ReadonlySet` and read-only arrays; grouping with a `Map` and keeping the order stable.
  - **React and React Native:** a `SectionList` with a header per team; accessibility of a multi-select (`accessibilityRole="checkbox"`, `accessibilityState={{ checked }}`, `accessibilityRole="header"`, a disabled button with `accessibilityState={{ disabled: true }}`); the same player in two sections with two different keys; a ref that stops a double press.
  - **Expo Router:** a new route under `src/app/teams/[teamId]/`, its title in the layout, `router.back()` after saving, and `useFocusEffect` to read when the screen is shown.
- **To check it:**
  - **D1:** `npm run verify` green after each task. On the iOS simulator and the Android emulator, install the current app from `main`, create teams, players and matches with the flow `004-upgrade-seed`, install D1 over it and run `004-upgrade-check`: everything is as before (T006). Then, on your iPhone with your real data, install D1 over the app and check the list of «T007»: every team, player, deactivated player, match and grid as before, sharing a team gives a code the other device reads, and nothing new shows anywhere.
  - **D2:** in a team, «Añadir de otro equipo» appears in the «Jugadores» header only when another team has someone who is not in this team; it opens «Jugadores de otros equipos», grouped by team; choose two players, «Añadir», and they are in the team, active; change the number of one of them from the other team and see it change in both; deactivate him in one team and see him active in the other; delete a team with a shared player and read the new message; the player's screen says «También en: …». VoiceOver and TalkBack read each row as a checkbox. The list is in T023.
- **Pending:** the questions for Fernando at the end of this section; nothing else waits for an answer.
  1. **Split into D1 and D2** (proposed above), or one delivery.
  2. **ADR-011, decision 2:** one data migration written by hand, with the limits of the ADR. Without it, the plan has no way to keep each player's team (see ADR-011, "Discarded alternatives").
  3. **The empty team's message.** RF-143 says that when no player will be deleted the message names only the matches. A team with no players at all also deletes no player, so it would read «Se borrarán también sus 0 partidos. No se puede deshacer.» instead of today's «Se borrarán también sus 0 jugadores y sus 0 partidos. No se puede deshacer.» (RF-015 of spec 001, D145). The plan applies RF-143 as written (the new text for the empty team too) and changes the test of spec 001 that pins today's text; confirm, or keep today's text for a team with no players.
  4. **A copy of your data before D1 (T007).** Your devices have no backup of the app's data (principle 5). Option A: before installing D1 on the iPhone, Xcode copies the app's container to your Mac ("Download Container"), and the copy is deleted after the check; it puts children's names on the Mac, outside the app, for the length of the test, and a Time Machine of the Mac would copy it. Option B (recommended): no copy; the migration is tested on databases shaped like yours, it runs on the simulator and emulator first over the current app (T006), and it is all or nothing: if it fails, nothing is deleted and the app shows «No se han podido abrir tus datos. No se ha borrado nada.» with «Reintentar» (RF-145).
  5. **The iPad.** Its signing profile ended on 2026-12-26 at 22:55 (spec 003, "Deviations"). The device tests T007 and T023 assume the iPhone only, plus the iPad if it can be signed again; reading a code from the iPad is then not checked.
  6. **Version.** D2 does not change `version` in `app.json` (it is 1.1.0, never published). If you want this spec released as 1.2.0, it is one more task before T023.
  7. **Two decisions taken from existing behaviour,** confirmed by approving the plan: if reading the players of the other teams fails when «Jugadores de otros equipos» opens, the screen shows «No se ha encontrado: puede que se haya borrado.», as the team and share screens do; and after a failed «Añadir», the message stays until the next press of «Añadir», as on the player's screen.

## Constitution check

| Principle                              | Met? | How                                                                                                                                                                                                                                                                                                                  |
| -------------------------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Inform, never block                 | Yes  | A shared player's number may be repeated in any of their teams; the warning is worked out per team and nothing is refused (RF-134, D142). The choice adds whoever is chosen; the only refusal is the spec's: a save that fails, or a player gone or already in the team, which is a failed save (D141 d).          |
| 2. Nothing changes by itself           | Yes  | A shared player's name and number change only when the coach saves them (RF-132); call-up snapshots keep theirs (RF-019). Adding is written only on «Añadir» (RF-138). Deleting a team never deletes a player who is in another team (RF-142). The migration changes no value: it moves each one to its new place. |
| 3. Offline, data only in a team's QR   | Yes  | No network, no new package. A team's code carries only that team and its players, in the same format and order as before (RF-146); an import links nothing (RF-147).                                                                                                                                              |
| 4. Every tap is saved at once          | Yes  | «Añadir» is one transaction, saved before the screen closes (RF-138); a team deletion is one transaction (RF-142); the three migrations run in one transaction, all or nothing (RF-145). Leaving or closing the choice adds nothing, because nothing is written before «Añadir».                                     |
| 5. Children's data                     | Yes  | No new place stores data (the new table is in the same database, already out of the backups); no `console`; deleting a team leaves no row of a player who is in no team, so a name never outlives the coach's deletion. Option A of question 4 would put a copy on the Mac: only if Fernando chooses it.             |
| 6. Simple                              | Yes  | One table more, one name and one number per player, no "choose all" (D144), no merge (D131), no removal (D130). The feature is the second real case of the same child in two teams (spec, "Purpose").                                                                                                              |
| 7. In Spanish                          | Yes  | The eight new keys of the spec's table go to `es.json`; `error.saveFailed` and `notFound.message` are reused. Team names in the choice are data, not texts.                                                                                                                                                            |
| 8. The repository is the source        | Yes  | Spec, plan, tasks, ADR-011, the migrations, the upgrade fixtures, the device checks and the reviews go to `main` in the three PRs.                                                                                                                                                                                  |
| 9. A single rules file                 | Yes  | `AGENTS.md` gets the new command row through ADR-011; no rule outside it.                                                                                                                                                                                                                                         |
| 10. Machines check and people decide   | Yes  | The migration is checked by tests on real-shaped data, with a test that shows the danger it avoids; the rules, the transaction and the screens are tests. Only a real device shows Fernando's own data after the update (T007, T023). Fernando answers the seven questions and approves.                        |
| 11. Whoever writes does not review     | Yes  | Codex reviews each delivery with `scripts/review.sh`; Security audits both (data and a migration in D1; a new route, data and navigation in D2).                                                                                                                                                                  |
| 12. Nothing is invented                | Yes  | Every behaviour is in the spec (D130–D145). The order of the players in a code (by ID) is what the app does today, now written down; the two decisions of question 7 come from existing screens and are asked; the empty team's message is asked (question 3).                                                   |
| 13. Process proportional to the change | Yes  | Large: full flow, two deliveries, one ADR.                                                                                                                                                                                                                                                                        |
| 14. Small, checkable steps             | Yes  | 24 tasks of at most three hours, one commit each, `verify.sh` green after each; the migration in three steps that each leave a working app.                                                                                                                                                                       |
| 15. Nothing is coded without approval  | Yes  | Plan and ADR-011 are drafts; no code before Fernando approves the spec, the plan and ADR-011, in one answer, and D2 starts only after he approves its revised part (ADR-004).                                                                                                                                     |
| 16. Rules only in `src/domain/`        | Yes  | `otherTeamGroups`, `alsoInTeams` and `teamDeletion` are pure functions; `duplicateNumbers` and the call-up functions are unchanged and get the players of one team. The interface only draws what the state gives it, the choice of which deletion text to show included.                                        |
| 17. A single code style                | Yes  | Existing layers and limits; the new names enter the glossary through ADR-011 in T001, before any code.                                                                                                                                                                                                             |
| 18. Tests look for bugs                | Yes  | Upgrade tests from the old schema on real-shaped data and on random data, with a negative control; every old test kept and none weakened; the seven kinds of scenario per task (phase 5); mutation ≥ 80 % and coverage ≥ 90 % of `src/domain/` in D2.                                                            |
| 19. Explain before and after           | Yes  | This section, and `summary.md`, one section per delivery (T008, T024).                                                                                                                                                                                                                                            |

## Deliveries

Proposed, for Fernando to decide (question 1). As ADR-004 asks for a split spec:

1. **Documentation PR,** branch `004-players-in-several-teams-spec`: `spec.md`, this plan, `tasks.md`, the phase 4 `review.md` and ADR-011. Before it is merged, the orchestrator makes the commit "004: approval recorded", which writes Fernando's approval, dated and with his words, in "Approved by" of `spec.md` and this plan, sets the spec's status to "Approved" and this plan's to "Approved", and sets ADR-011 to "Accepted" with the date and his words in "Decided by". It is not a task.
2. **D1 · Memberships in the database, nothing visible,** branch `004-players-in-several-teams-d1`: T001–T008, phases 5 to 9, its own PR "004 D1: players and memberships in the database", its device test (T007) and its section in `summary.md`. The spec goes to "In progress" in T001 and stays there.
3. **D2 · Players in several teams for the coach,** branch `004-players-in-several-teams-d2`: T009–T024. Before it starts, the Planner reviews D2's part of this plan and of `tasks.md` with the lessons of D1, records the changes in "Deviations", and Fernando approves it again. Its PR "004 D2: add players from another team" ends with T024, which sets the spec to "Closed".

If Fernando prefers one delivery, the tasks keep their order and IDs on one branch `004-players-in-several-teams`; T006–T008 then merge into T022–T024, and the documentation PR is not needed.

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

| #    | Made by                                        | Task | What it does                                                                                                                                                                                                   |
| ---- | ---------------------------------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0001 | `npm run db:generate` (schema with both shapes) | T003 | `CREATE TABLE memberships` with its key, its foreign keys and its index.                                                                                                                                       |
| 0002 | `npm run db:generate:custom`, then one statement | T003 | ``INSERT INTO `memberships` (`team_id`, `player_id`, `is_active`) SELECT `team_id`, `id`, `is_active` FROM `players`;`` Nothing else.                                                                          |
| 0003 | `npm run db:generate` (final schema)           | T005 | Drops `players.team_id` and `players.is_active`. Expected: drizzle-kit's rebuild of `players` (`__new_players`, copy of `id`, `name`, `number`, `DROP TABLE players`, rename). The Implementer reads the SQL, writes it in the commit body, and the upgrade tests decide. |

- On a device that has the current app, the three run together in the migrator's one transaction (all or nothing, RF-145). On a new install the four run, the copy finding no player.
- **Foreign keys (T002, ADR-011).** `openAppDatabase` becomes: open, `PRAGMA journal_mode = WAL`, `PRAGMA foreign_keys = OFF`, `migrate`, `PRAGMA foreign_keys = ON`; a throw at any step closes the connection as today, so «Reintentar» starts again from a clean connection with foreign keys set again. `tests/support/test-database.ts` does the same. No `PRAGMA foreign_key_check` at run time: the upgrade tests run it on every fixture, and an app that refused to open on a violation would leave the coach with nothing (principle 6).
- **IDs after the rebuild.** The rebuild copies every `id`, so `call_up_entries.player_id` and `memberships.player_id` still match. SQLite remembers the largest ID ever given through `sqlite_sequence`; after the rebuild it is the largest ID still in the table, so a new player may get the ID of a player deleted with a team long ago. Nothing points to such an ID any more (its call-up entries went with its team), so it is harmless; a test checks that a new player's ID is above every ID in `players`, `memberships` and `call_up_entries`.
- `package.json` gains `"db:generate:custom": "drizzle-kit generate --custom && node scripts/bundle-migrations.mjs"` (T003). `npx drizzle-kit check` in `verify.sh` keeps checking the journal.

**Repositories after D1 (T004, T005).** Same names, and the same `PlayerRecord` shape (`id`, `teamId`, `name`, `number`, `isActive`), where `teamId` and `isActive` now come from the membership of the team asked for:

```ts
// src/data/player-repository.ts
/** RF-140: a new player in this team only, active there; the player and the membership in one transaction. */
export function createPlayer(db: AppDatabase, values: NewPlayerValues): PlayerRecord;
/** The team's players with their state in it, by player ID: the order of the team's code (RF-146). */
export function listPlayers(db: AppDatabase, teamId: number): PlayerRecord[];
/** RF-132: the name and number of a player who is in `teamId`, which every team of the player sees. */
export function updatePlayer(db: AppDatabase, teamId: number, playerId: number, values: PlayerEditValues): PlayerRecord | undefined;
/** RF-133: the player's state in `teamId` only. */
export function setPlayerActive(db: AppDatabase, teamId: number, playerId: number, isActive: boolean): PlayerRecord | undefined;

// src/data/team-repository.ts
/** RF-142: the team, its matches and memberships (cascades) and its players left in no team, in one transaction. */
export function deleteTeam(db: AppDatabase, teamId: number): void;
```

- `listPlayers` is `players` inner-joined with `memberships` on the team, `ORDER BY players.id`. Every state function of specs 001–003 calls it, so they all see each team's own state without a change (RF-133, RF-134).
- `updatePlayer` and `setPlayerActive` gain `teamId`: an update of a player who is not in that team changes nothing and returns `undefined`, as an unknown ID does today. `squad-player-actions.ts` passes the open team's ID; nothing else in the state changes.
- `createPlayer` writes the player and the membership in one transaction; `createPlayerInMatch` (RF-035) calls it inside its own transaction (a savepoint), so a failure of the call-up entry still leaves nothing (RF-140).
- `createTeamWithPlayers` (spec 003) writes the team, then each player and their membership, one player at a time, so the players' IDs follow the order of the code (T012 S9 of spec 003 pins it) (RF-147).
- `deleteTeam` reads the team's player IDs, deletes the team (its matches, call-up entries, marks and memberships go by cascade) and deletes those players that have no membership left (`notExists`), all in one `db.transaction`. A player who is in another team keeps their row, their name and number, their other memberships and their call-up entries in the other teams' matches (RF-142, E-118).
- `countTeamContents` counts the team's memberships in D1 (the same number as today, since nobody is shared yet); in D2 it is replaced by `countTeamMatches` and `teamDeletion` (T013).
- **While expanding (T004 only):** `players.team_id` and `players.is_active` still exist and are `NOT NULL`, so the writes of T004 fill them too, with the values they would have had; T005 removes those lines with the columns. No read uses them after T004.

**Repositories added in D2 (T011, `src/data/membership-repository.ts`):**

```ts
/** RF-136, RF-144: every player of every team, one row per membership, by team ID then player ID. */
export function listAllTeamPlayers(db: AppDatabase): PlayerRecord[];
/** RF-137, RF-138: puts the players into the team, active, in one transaction; all or none. Throws if a player does not exist, is already in the team or is given twice, or the team does not exist. */
export function addMemberships(db: AppDatabase, teamId: number, playerIds: readonly number[]): PlayerRecord[];
```

The refusals of D141 d are the database's own: the primary key refuses a player already in the team (or given twice), and the foreign keys refuse a player or a team that does not exist; any of them throws inside the transaction and nothing is written.

### Domain: types and functions

D1 changes nothing in `src/domain/`. `Player` keeps its fields; ADR-011 says what they mean now: a player as one team sees them. `duplicateNumbers`, `initialCallUp` and the functions that offer players for a call-up already take one team's players and look at `isActive`, so they work per team with no change (RF-133, RF-134).

Two new files in D2. Every function is pure, never throws for expected input and never mutates its arguments.

**`src/domain/other-team-players.ts`** (T009, T010):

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
 * players are listed (D135). No group means «Añadir de otro equipo» is not shown (D133).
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

**`src/domain/team-deletion.ts`** (T010):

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

The data layer's `deleteTeam` deletes exactly the players that `teamDeletion` counts as deleted, both by the same definition ("in no other team"); a state test of T013 checks on random data that the count shown is the count deleted.

### State

**D1.** Only `src/state/squad-player-actions.ts` changes: it passes the open team's ID to `updatePlayer` and `setPlayerActive` of the data layer. `readTeamShare`, the new-match draft, the match session and the import keep their code; their tests prove it.

**D2, the open team (T012, `src/state/squad-team-memberships.ts`).** `SquadState` gains two read-only fields, filled by `openTeam` from one more read (`listTeams` and `listAllTeamPlayers`) and the two domain functions:

```ts
/** RF-144: the other teams of each player of the open team who is in another team; others are absent. */
readonly alsoIn: Readonly<Record<PlayerId, readonly Team[]>>;
/** RF-135: whether «Añadir de otro equipo» shows: another team has someone who is not in the open team. */
readonly canAddFromAnotherTeam: boolean;
```

`openTeam` runs on every focus of the team screen (`useOpenRouteTeam(..., "every-focus")`), so a player created in another team, a team deleted or imported, or players added, show the next time the team screen is shown (E-111 case 3). A failing read is the `notFound` of today. `addPlayer` in this team changes neither field (a new player is in this team only).

**D2, deleting (T013, `src/state/squad-team-deletion.ts`).** `teamContents(teamId)` returns `TeamDeletion | null`, from `listAllTeamPlayers`, `countTeamMatches` and `teamDeletion`; null when the team does not exist or a read fails, as today. `deleteTeam` does not change (the data layer keeps the shared players).

**D2, adding (T014, `src/state/squad-add-from-another-team.ts`).** The squad store gains:

```ts
/** RF-137, RF-138: puts the chosen players into the open team, active; all or none. */
addFromAnotherTeam(playerIds: readonly PlayerId[]): SaveResult;
```

It reads first (the open team's players and every team's players), writes with `addMemberships`, then builds the new players list, `alsoIn` and `canAddFromAnotherTeam` in memory and publishes them once (RF-085, "read first, write last"). An empty list, a list with the same ID twice or no open team is `unchanged` and writes nothing; any throw is `saveFailed` and changes nothing in memory or on disk.

**D2, the choice store (T015, `src/state/add-from-another-team-store.ts`).** One per choice screen, made by `newAddFromAnotherTeam(teamId)` in `app-stores.ts`, as `newTeamImport` in spec 003:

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
export function createAddFromAnotherTeam(db: AppDatabase, squad: SquadStore, teamId: TeamId): AddFromAnotherTeamStore;
```

- `load` reads `listTeams` and `listAllTeamPlayers` and asks `otherTeamGroups`; a throw gives `notFound` (question 7). A team that does not exist gives `notFound`.
- `toggle` keys by player ID, so a player who is in two groups is chosen or not in both (D134 a, E-110). `chosen` is never written to the database and the store is never saved: leaving the screen or closing the app adds nothing (RF-138, E-114).
- `confirm` does nothing when `chosen` is empty (the button is disabled anyway, D134 b) or while a confirm is running (D141 c: a closure flag set before the write, as `team-import-store.ts` does). It calls the squad store's `addFromAnotherTeam(chosen)`: `saved` gives `status: "saved"` (the screen goes back, D141 a); `saveFailed` keeps `choosing` and `chosen` as they were and sets `saveFailed: true` (D141 b); the next `confirm` clears it first (question 7). A player who vanished or is already in the team makes the whole write fail, which is the same `saveFailed` (D141 d).

### Interface and navigation

**Team screen (T018).** `TeamSectionHeader` of `src/ui/team-sections.tsx` gains an optional `onAddFromAnotherTeam?: () => void`. When it is given and the section is «Jugadores», the header shows, after the title, a text button `team.addFromAnotherTeam` («Añadir de otro equipo»), at least 44 × 44 points, `accessibilityRole="button"`. The team screen passes it only while `canAddFromAnotherTeam` is true, with a ref that stops a double press from opening two choice screens (the guard of «Compartir equipo», lifted on focus). The header looks the same whether the team has players or none (E-111). «Nuevo jugador», «Nuevo partido» and «Compartir equipo» do not move.

**Choice screen (T016, T017), route `src/app/teams/[teamId]/add-from-another-team.tsx`.** A normal stack screen (header Back, iOS swipe-back and Android Back close it with nothing added, E-114), title `addFromAnotherTeam.title` («Jugadores de otros equipos») from the `optionsTable` of `src/app/_layout.tsx`. It opens the team with `useOpenRouteTeam(id, store, "if-another")`, as the player screen, owns one store from `newAddFromAnotherTeam(id)` (created once with `useState`) and calls `load` from `useFocusEffect`.

- `OtherTeamPlayerList` (`src/ui/other-team-player-list.tsx`, T016): a `SectionList` with one section per group; the header is the team's name with `accessibilityRole="header"`; each row shows the number and the name, has `accessibilityRole="checkbox"` and `accessibilityState={{ checked }}`, its label being the number and the name (read with the state by VoiceOver and TalkBack), a check mark drawn with `SymbolView` of `expo-symbols` (already in the app: `checkmark.square.fill` and `square` on iOS, `check_box` and `check_box_outline_blank` on Android) and not only a colour, and at least 44 points of height, as the team's list (D143). The same player in two groups has two rows with two keys (`teamId-playerId`) and one state.
- Under the list, the full-width primary button `addFromAnotherTeam.confirm` («Añadir»), disabled with `accessibilityState={{ disabled: true }}` while nothing is chosen (D134 b, D143), and `SaveErrorBanner` (`error.saveFailed`) while `saveFailed` (E-113).
- `saved`: `router.back()` to the team screen, which reopens the team on focus and shows the new players sorted (D141 a, E-101). `notFound`: `NotFound`. `loading`: nothing.
- No other texts: the group headers are team names, the rows numbers and names.

**Player's screen (T019, `src/app/teams/[teamId]/players/[playerId].tsx`).** With `alsoIn[playerId]` not empty, `PlayerTeamsNote` (`src/ui/player-teams-note.tsx`) shows `player.alsoIn` («También en: {{teams}}», the names joined with ", " in the order given) above the fields and `player.sharedEditNote` under them (RF-144, E-126); a player who is only in this team sees neither. «Guardar» asks nothing more. `PlayerActions` gains `shared: boolean`; when true the deactivation message is `confirm.deactivatePlayer.message`, one space, and `confirm.deactivatePlayer.onlyThisTeam` (E-127). There is still no action to remove or delete a player (RF-141, E-125). `PlayerForm` gets a `header` slot for the first text if its `children` slot (under the fields, where `PlayerActions` already goes) is not enough; the Implementer chooses and records it.

**Team deletion (T020, `src/ui/team-delete-actions.tsx`).** `readContents` returns `TeamDeletion | null`. The message is `confirm.deleteTeam.message` (players to delete and matches, with the plurals of RF-015) when `deletedPlayers > 0`, and `confirm.deleteTeam.messageNoPlayers` (matches only) when it is 0, including a team with no players at all (question 3); when `keptPlayers > 0`, one space and `confirm.deleteTeam.sharedPlayers` follow (E-120, E-121). Which text to show is drawing, not a rule: the counts come from the domain.

**Links.** `+native-intent.ts` is unchanged: a link can start the app on the choice screen as on any team screen, and nothing is written there before «Añadir» (Security checks it in T024).

**Texts (`src/i18n/es.json`).** Exactly the spec's table: `team.addFromAnotherTeam` (T018), `addFromAnotherTeam.title` and `addFromAnotherTeam.confirm` (T017), `player.alsoIn` and `player.sharedEditNote` (T019), `confirm.deactivatePlayer.onlyThisTeam` (T019), `confirm.deleteTeam.sharedPlayers` and `confirm.deleteTeam.messageNoPlayers` (T020); existing `error.saveFailed` (T017) and `notFound.message`, through the existing `NotFound` component (T017).

### What the sources say (read on 2026-12-26)

`docs.expo.dev` and `sqlite.org` could not be reached from the planning session. The Implementer reads the SDK 58 pages they need (`https://docs.expo.dev/versions/v58.0.0/`, `llms.txt`) before T002, T016 and T017 and writes in the commit body what they say (rule 8 of `tasks.md`).

- `drizzle-orm`, `src/sqlite-core/dialect.ts` on the `main` branch of GitHub: `SQLiteSyncDialect.migrate` runs `BEGIN`, every pending migration and the journal insert, then `COMMIT`, and `ROLLBACK` on a throw; the async dialect wraps them in `session.transaction`. The installed version is `^0.45.4`: the Implementer confirms it in `node_modules/drizzle-orm/sqlite-core/dialect.js` in T002.
- Expo SDK 58 docs of `expo-sqlite` (the `sdk-58` branch of the Expo repository, `docs/pages/versions/v58.0.0/sdk/sqlite.mdx`): PRAGMA statements such as `PRAGMA foreign_keys = ON` and `PRAGMA journal_mode = WAL` are run with `exec`; nothing about migrations beyond drizzle-kit generating them.
- SQLite, from its documentation (not opened in this session, proved by T002): `PRAGMA foreign_keys` is a no-op inside a transaction; `DROP TABLE` with foreign keys on first deletes every row, and that delete runs the `ON DELETE` actions of the child tables; SQLite's "other kinds of table schema changes" procedure turns foreign keys off before the transaction and checks them after.

## New dependencies

None. `expo-symbols`, already in the app, draws the check marks; Drizzle, `expo-sqlite`, drizzle-kit and `better-sqlite3` are already there.

## Security

The Security role audits D1 (data, a migration, the way the database opens) in T008 and D2 (data, a new route, navigation) in T024. ADR-011 adds to `docs/security.md` the item of its decision 4. For this spec also:

- [ ] D1: every row of `teams`, `players` (name and number), `matches`, `call_up_entries` and `marks` of a real-shaped database is the same after the upgrade, `PRAGMA foreign_key_check` is empty, and foreign keys are on in the open app.
- [ ] D1: a team deletion leaves no player row without a membership (no child's name stays after the coach deletes the team), and never deletes a player who is in another team or their call-up entries in that team's matches.
- [ ] D2: the choice screen writes only from «Añadir», once, in one transaction; opening it from a link writes nothing.
- [ ] D2: a team's QR code still carries only that team's players, with their state in it, and nothing about their other teams (RF-146).

## Risks

| Risk | Likelihood | Mitigation |
| ---- | ---------- | ---------- |
| The rebuild of `players` deletes every call-up entry and mark through the cascades, because the migrator's transaction ignores `PRAGMA foreign_keys=OFF`. | Certain if not handled | Foreign keys off before the migrator and on after (T002, ADR-011); a test with a toy schema shows the loss with foreign keys on and none with them off (T002); the upgrade tests of T005 compare every row of every table and run `foreign_key_check`; the upgrade on the simulator and the emulator (T006) and on the iPhone (T007). |
| drizzle-kit generates something else for 0003 (for example `ALTER TABLE … DROP COLUMN`, which SQLite refuses for a column in a foreign key). | Medium | The Implementer reads the SQL and records it; the upgrade tests fail on any migration that throws or changes data; a different but correct rebuild is accepted and recorded in "Deviations". |
| A real device holds data the fixtures do not have (rows written by older builds, odd text). | Low | The fixtures are built from what the app's forms and import can write, plus a fast-check property on random rows; the simulator and emulator upgrade from the build of `main` (T006); if the migration throws on a device, the transaction rolls back and the app shows «Reintentar», with nothing deleted (RF-145, RF-085). |
| No backup and no way back: an older build cannot open the migrated database. | Low | Never install an older build over D1 (recorded in `summary.md`); question 4 offers a copy before T007. |
| Tests of closed specs change: the schema tests of spec 001 (five tables, the SQL text), the fixtures that insert players with `team_id`, and the empty team's deletion message (question 3). | Certain | Each change is named in its task; no assertion is removed without a stronger one in its place; Codex reviews them (constitution 18). |
| A player chosen in two groups is sent twice and the primary key refuses the whole addition. | Low | The store keys the choice by player ID; `addFromAnotherTeam` treats a repeated ID as `unchanged`; tests in T014 and T015. |
| The QR code of an unchanged team changes after the update. | Low | Order by player ID, as today; frozen codes made by today's app compared after the upgrade (T002, T005). |
| The team screen reads every team's players on each focus. | Low | Tens of rows in one query; measured on the iPhone in T023. |
| The iPad cannot be signed again for the device tests. | High | Question 5: the iPhone alone, recorded in `summary.md`. |
| Two deliveries take more of Fernando's time (two device tests, two reviews). | Certain | D1's device test is short (nothing new to try: T007's list); accepted with question 1. |
| Mutation testing slows every local run of D2 (the domain changes). | Certain | `STRYKER_INCREMENTAL=1`; full runs in T009, T010, T024 and in tasks that change `tests/support/`. |

## Test strategy

- **Migration (D1):** `tests/support/pre-004-database.ts` builds a database at the first schema (migration 0000 only) with real-shaped data written with parameterised SQL: four teams (one empty, one with no matches, one imported), about 40 players with accents and «00», deactivated players, two separate Juan 7 in two teams (E-122), a team deleted earlier (gaps in the IDs), matches with call-ups whose snapshot differs from the player's current name and number (RF-019), starters and subs, overtimes and results. Each upgrade test runs the remaining migrations as the app does and compares every row of every table before and after, the memberships against the old `team_id` and `is_active`, `foreign_key_check`, foreign keys on afterwards, and the codes of the teams against the frozen ones. A fast-check property does the same on random old databases. A negative control runs the same upgrade with foreign keys on and shows the lost call-up entries, so the test would see the danger. A migration that throws halfway leaves the old database as it was, and the app shows `db.openFailed` with «Reintentar» (RF-145, through the start-up harness of spec 001).
- **Data:** the real in-memory database; shared players are made with `addMemberships` in D2, or with a fixture that inserts a membership in D1.
- **State:** real stores on the in-memory database, two stores on the same database to prove what was saved, spies that make the reads and the write throw (rule 2 of `tasks.md`); for E-103–E-109 and E-124, the squad store, the new-match draft and the match session with a player in two teams.
- **Domain (D2):** `it.each` tables for E-102, E-110–E-112, E-117–E-121, E-126 and E-127, and fast-check properties: a group never holds a player of the team, every player of another team who is not in it is in the group of each of their other teams, groups and players are sorted, `alsoInTeams` never holds the team itself, `deletedPlayers + keptPlayers` equals the team's players. Coverage ≥ 90 %, Stryker ≥ 80 %.
- **Interface (D2):** React Native Testing Library through `renderRouter` with real stores, the back handler double of spec 002 for Android Back, at 375 × 667, 667 × 375, 1024 × 768 and 768 × 1024; the accessibility props of every row and of «Añadir».
- **Maestro:** `e2e/004-upgrade-seed.yaml` and `e2e/004-upgrade-check.yaml` (D1, T006), and `e2e/004-add-from-another-team.yaml`, `e2e/004-shared-player.yaml` and `e2e/004-delete-shared-team.yaml` (D2, T022), on Release builds of the iPhone 17 simulator and the Android phone emulator, each with a static Jest test in `tests/e2e/`.
- **By hand (T007, T023):** what only a real device shows: Fernando's own data after the update, VoiceOver and TalkBack on the choice, and a code shared from a team with a shared player read by another device.

## ADR

[ADR-011](../../docs/decisions/ADR-011-players-in-several-teams.md), proposed: the glossary rows of D139 (three changed, five new), data migrations made with `npm run db:generate:custom` and holding only `INSERT` and `UPDATE`, migrations run with foreign keys off, and one audit item in `docs/security.md`. It is accepted in the approval commit, with the spec and this plan, and applied in T001, before any code. ADR-004 changes only its counter (T001).

## Deviations

| Date | What changes from the plan | Reason | Approved by |
| ---- | -------------------------- | ------ | ----------- |
