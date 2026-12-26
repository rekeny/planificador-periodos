# ADR-011 · Players in several teams: glossary terms and data migrations

- **Status:** Proposed <!-- Proposed | Accepted | Superseded by ADR-NNN -->
- **Date:** 2026-12-26
- **Decided by:** — (to be accepted by Fernando with spec 004 and its plan; the terms of decision 1 come from D139, accepted by Fernando on 2026-12-26)

## Context

Spec 004 (`specs/004-players-in-several-teams/`) lets one player belong to several teams. A player keeps one name and one number in all of them, and each team keeps its own active or deactivated state for that player (RF-131–RF-134). Two things in the architecture change with it.

**The glossary.** Three rows of the glossary of `docs/architecture.md` now mean something per team («Jugador, dorsal, activo», «Desactivado» and «Dorsal repetido»), and the spec adds concepts that the code will name: the membership of a player in a team, «Añadir de otro equipo» and its choice «Jugadores de otros equipos», «También en», and what deleting a team deletes. The glossary is part of the architecture, so changing it needs an approved ADR (constitution, principle 17; `AGENTS.md` rule 11), as ADR-006 and ADR-008 did. Fernando accepted the words on 2026-12-26 (D139) and left the names in the code to the Planner.

**The migration.** Today `players` has `team_id` (the only team of the player, with a cascade from `teams`) and `is_active`. The new model moves both into a new table, `memberships`, with one row per player and team. This is the first migration after the app reached real devices, and it has to keep every team, player and match as they are (RF-145). Two facts make it delicate:

1. **Moving data is not a schema change.** drizzle-kit generates a migration from the difference between two versions of `src/data/schema.ts`. It can create `memberships` and it can drop the two columns of `players`, but it cannot know that every player must first get a membership row with their `team_id` and `is_active`. That needs one `INSERT … SELECT` statement written by a person. `AGENTS.md` ("Commands") says that migrations are never written or edited by hand.
2. **Dropping a column rebuilds the table, and a rebuild can delete through the cascades.** SQLite cannot drop a column that is part of a foreign key, so drizzle-kit drops `players.team_id` by building a new table, copying the rows, dropping the old `players` and renaming the new one. drizzle-kit writes `PRAGMA foreign_keys=OFF` before those statements, but Drizzle's migrator runs every pending migration inside one transaction (`BEGIN` … `COMMIT`, read in the source of `drizzle-orm`, `sqlite-core/dialect.ts`, on 2026-12-26), and SQLite ignores that pragma inside a transaction. With foreign keys on, `DROP TABLE players` first deletes every row of `players`, and the `ON DELETE CASCADE` of `call_up_entries.player_id` then deletes every call-up entry of every saved match, and with them every mark. The app turns foreign keys on before it runs the migrations (`src/data/database.ts`), and so does the test database (`tests/support/test-database.ts`). So the generated migration, run as the app runs it today, would empty the grids of every saved match. (The two SQLite facts come from SQLite's documentation, which could not be opened from the planning session; task T002 of spec 004 proves both with a test before any real migration exists.)

## Decision

1. **Glossary.** In `docs/architecture.md`, "Glossary", three rows change their meaning and five rows are added, before any code uses the names.

   Changed rows (same first and last column):

   | In the app (Spanish)    | Meaning                                                                                                                                                                                                                    | In the code                    |
   | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
   | Jugador, dorsal, activo | Player, shirt number, active. A player has one name and one number in every team they are in, and an active state in each of those teams. A `Player` is a player as one team sees them: `teamId` is that team and `isActive` the state there | `Player`, `number`, `isActive` |
   | Desactivado             | Player not offered in the new call-ups of that team; their other teams do not change                                                                                                                                      | `isActive: false`              |
   | Dorsal repetido         | Two players active in the same team with the same number                                                                                                                                                                  | `duplicateNumbers`             |

   New rows, after the row «Desactivado»:

   | In the app (Spanish)       | Meaning                                                                                                                                                                                   | In the code                                                                                                              |
   | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
   | —                          | Membership: a player in one team, with their active state in that team; at most one per team and player. A player is deleted when the last team they are in is deleted                    | `memberships` (table), `listAllTeamPlayers`                                                                              |
   | Añadir de otro equipo      | Put into a team players who already exist in other teams; saved in one transaction, all or none; they are active in that team                                                            | `addFromAnotherTeam`, `canAddFromAnotherTeam`, `addMemberships`, route `teams/[teamId]/add-from-another-team`            |
   | Jugadores de otros equipos | The choice of «Añadir de otro equipo»: the players of the other teams who are not in this team, grouped by team; a player who is in two other teams is in both groups and is one choice | `OtherTeamGroup`, `otherTeamGroups`, `OtherTeamPlayerList`, `AddFromAnotherTeamState`, `AddFromAnotherTeamStore`, `createAddFromAnotherTeam`, `newAddFromAnotherTeam` |
   | También en                 | The other teams of a player, sorted as the list of teams                                                                                                                                  | `alsoIn`, `alsoInTeams`, `PlayerTeamsNote`                                                                               |
   | —                          | What deleting a team deletes and keeps: its matches, its players who are in no other team, and the players who stay in their other teams                                                  | `TeamDeletion`, `teamDeletion`                                                                                           |

2. **Data migrations.** `AGENTS.md`, "Commands", and `docs/architecture.md`, "Conventions", allow one kind of migration written by a person:
   - It is created empty by drizzle-kit, with `npm run db:generate:custom` (`drizzle-kit generate --custom && node scripts/bundle-migrations.mjs`), so it has its place in the journal and its snapshot like any other.
   - It holds only statements that move or copy rows (`INSERT … SELECT`, `UPDATE`), never a statement that creates, changes or drops a table, a column or an index: those always come from `src/data/schema.ts` through `npm run db:generate`.
   - It is tested on a database with data shaped like the real one, upgraded from the schema before it.
   - Once committed, it is never edited, like every other migration.

   The row of `npm run db:generate` in `AGENTS.md` becomes: "After changing `src/data/schema.ts`: generate the migration with drizzle-kit and bundle it for the app. Migrations are never edited, and only a data migration (next row) is written by hand". A new row follows: "`npm run db:generate:custom` · Create an empty data migration, for rows that must move between tables, which drizzle-kit cannot know; it holds only `INSERT` and `UPDATE` statements (`docs/architecture.md`, "Conventions")".

3. **Migrations run with foreign keys off.** The app (`src/data/database.ts`) and the test database (`tests/support/test-database.ts`) turn foreign keys off before running the migrations and on again right after them, as SQLite's own procedure for changing a table asks. While the migrations run, no cascade can delete a row; once they are done every query runs with foreign keys on, as today. A new bullet in `docs/architecture.md`, "Conventions": "**Migrations.** drizzle-kit generates them from `src/data/schema.ts`, and only a data migration is written by hand (ADR-011). They run with foreign keys off, which the app and the test database turn on again afterwards: SQLite drops a column by rebuilding its table, and `DROP TABLE` with foreign keys on would delete, through the cascades, every row that points to it."

4. **`docs/security.md`**, "Audit of each change", gets one item: "A migration never deletes data: foreign keys are off only while the migrations run, a data migration holds only `INSERT` and `UPDATE` statements, a migration that rebuilds a table is tested on a database shaped like the real one, and deleting a team leaves no player who is in no team."

5. **When it applies.** This ADR is accepted in the commit "004: approval recorded", with spec 004 and its plan. Task T001 of spec 004 then writes decisions 1 to 4 into `docs/architecture.md`, `AGENTS.md` and `docs/security.md`, before any code of spec 004 is written. The script `db:generate:custom` is added to `package.json` by the first task that uses it (T003).

## Discarded alternatives

- **Keeping `players.team_id` as the team where the player was created**, and moving it to another of the player's teams before that team is deleted: no table is rebuilt and no data migration is needed, but the column would lie (a player is in several teams, not in one), the active state would live in two places, and every query of a team's players would have to look at two tables anyway.
- **Copying the memberships in TypeScript when the app starts**, after the migrations: it is not in the same transaction as the schema change. If the app closes between the two, the players have no team, and the next start cannot tell which team was theirs because the column is already gone.
- **Editing the migration that drizzle-kit generates** to add the `INSERT … SELECT`: it breaks the rule "never edited", and a later `drizzle-kit generate` or `check` could not tell a generated statement from a hand-written one. A separate data migration keeps the two apart.
- **Turning foreign keys off inside the migration:** SQLite ignores `PRAGMA foreign_keys` inside a transaction, and Drizzle's migrator opens one around every pending migration. The pragma has to be set before the migrator starts.
- **Backing up `call_up_entries` and `marks` inside the migration and restoring them after the rebuild:** more hand-written SQL, which decision 2 keeps to rows that move; turning foreign keys off during the migrations protects every table at once, now and in later migrations.
- **Making task IDs global:** declined by Fernando on 2026-12-03 (ADR-008); task IDs stay per spec, as ADR-004 says.

## Consequences

- The glossary has three changed and five new rows. `AGENTS.md` gets the new command row and the changed one, `docs/architecture.md` one convention and `docs/security.md` one audit item. The constitution, the layers, the stack and the permissions do not change, and no dependency is added.
- Every later migration also runs with foreign keys off. A later migration that needs rows moved uses `npm run db:generate:custom` with the same limits.
- The tests of spec 001 that read the text of the generated SQL (`tests/data/migration-sql.test.ts`) read the schema of the migrated database instead, because the text of four migrations no longer describes the final tables one by one (spec 004, T003).
- An older build of the app cannot open a database that this version has migrated: its queries would look for `players.team_id`. An older build must never be installed over this version (spec 004, "Risks", and `summary.md`).
- No code of spec 004 uses the names of decision 1 before T001. If Fernando renames a term, the Planner renames it in `plan.md`, `tasks.md` and here first.
