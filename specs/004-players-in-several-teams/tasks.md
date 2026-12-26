# Tasks · 004 Players in several teams

Legend: `[ ]` pending · `[x]` done. Each task is one commit, `T0NN RF-NNN: description`.

<!-- The RF and E IDs go on the same line as the checkbox: scripts/check-traceability.mjs reads them. -->

Two deliveries, D1 and D2, after a documentation-only PR (`plan.md`, "Deliveries"; Fernando decides whether to split, question 1 of `plan.md`). Task IDs are per spec, as ADR-004 says: T001–T024 here are tasks of spec 004, and a task of another spec is always written "of spec 001" or "of spec 003". The order of the IDs is the order of work. Every task is at most three hours of work.

Before T001, the orchestrator makes the commit "004: approval recorded", which writes Fernando's approval of the spec, the plan and ADR-011, given in one answer, in "Approved by" of `spec.md` and `plan.md`, sets the spec's status to "Approved" and the plan's to "Approved", and sets ADR-011 to "Accepted" with the date and his words in "Decided by". It is not a task. His answers to the seven questions of `plan.md` ("Pending") are recorded before it, in the spec through the Clarifier when they change behaviour or texts (questions 3 and 7) and in `plan.md` otherwise.

## Rules for every task

1. **Mutation testing.** D1 does not change `src/domain/`, so `verify.sh` runs no Stryker there, except the forced run of T008. D2 changes it from T009 on: use `STRYKER_INCREMENTAL=1 npm run verify`, and a full local run (`STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify`) in T009, T010 and T024 and in any task that changes `tests/support/`, `tests/setup/`, `jest*.config.js` or `stryker.config.json`. Run Stryker with no `ios/` or `android/` folder in the working copy. A survivor outside the ones already classified is a finding.
2. **Read first, write last.** Every write path reads what it needs before the write (the team's players and every team's players before `addMemberships`; every team's players before a deletion's counts); each one has a test where the write throws and one where the read before it throws (RF-085 of spec 001).
3. **Migrations.** Only `npm run db:generate` and, for the data migration of T003, `npm run db:generate:custom` (ADR-011). A generated migration is never edited, and the data migration holds only its `INSERT … SELECT`. Every migration task runs the upgrade from the first schema on the real-shaped fixtures of T002 and records the generated SQL in the commit body.
4. **Old tests are kept.** A test of specs 001–003 that has to change (the schema tests, fixtures that insert players with `team_id`, the empty team's deletion message) changes in the task that needs it, is named in the commit body, keeps its IDs and loses no assertion without a stronger one in its place (constitution 18).
5. **No store update while rendering.** `openTeam`, `load` and the reads of the deletion counts are called from effects and handlers, never while rendering; the choice store is created once per screen with `useState(() => newAddFromAnotherTeam(id))`.
6. **Layout in the assembled screen.** The choice screen, the team screen and the player's screen are tested through `renderRouter` at 375 × 667 and 667 × 375 (phone) and 1024 × 768 and 768 × 1024 (tablet). Jest has no layout engine: the geometry is checked on the device in T023.
7. **Size limits.** 250 lines per file and, in `src/`, 60 lines per function, complexity 10, 4 parameters and 3 levels of nesting. `src/state/squad-store.ts` (196 lines) only gets the wiring of `alsoIn`, `canAddFromAnotherTeam` and `addFromAnotherTeam`; their logic goes in `squad-team-memberships.ts` and `squad-add-from-another-team.ts`.
8. **Texts.** Only the keys of the spec's "Spanish texts" table, named in each task's "Done when", and the existing `error.saveFailed`, `notFound.message` and `common.cancel`. A text that is not there stops the task (`[DOUBT]`) and goes to the spec first, with Fernando's approval.
9. **Glossary gate.** No code uses a name of ADR-011's glossary rows (`memberships`, `listAllTeamPlayers`, `addMemberships`, `addFromAnotherTeam`, `canAddFromAnotherTeam`, `OtherTeamGroup`, `otherTeamGroups`, `alsoIn`, `alsoInTeams`, `TeamDeletion`, `teamDeletion`…) before the T001 commit. If Fernando renames one, it is renamed in `plan.md`, here and in ADR-011 first.
10. **Expo first.** Before code that touches an Expo or React Native API (`expo-sqlite`, `useFocusEffect`, `router.back`, `SectionList`, the accessibility props, `SymbolView`), the Implementer reads the SDK 58 docs (`https://docs.expo.dev/versions/v58.0.0/`, `https://docs.expo.dev/llms.txt`) or the installed package's source, and writes in the commit body what they say.
11. **Maestro.** As in spec 003: Release builds (`e2e/README.md`), the iPhone 17 simulator and the Android phone emulator, the commit and the build type in `review.md`; each flow has a static Jest test in `tests/e2e/` and its IDs only in its `name`; file names start with `004-`; a problem of the app found by a run gets an ID (`F-004-NN`) in `review.md` and is fixed on the branch before the task is ticked.
12. **Device checks are their own tasks (T007, T023).** A line that fails is a finding `F-004-NN` that Fernando decides before the next task starts.

## Scenarios

Written by the Test designer in phase 5, in each task's "Scenarios", with the seven kinds of `docs/architecture.md`, "Tests", one numbered scenario per line (`**S1** · level · IDs: situation and expected result`), as in spec 003. Every acceptance criterion of US1–US5 has at least one scenario, and so has every RF-131–RF-147 and E-101–E-127. Test names carry the IDs of their line. In D2, phase 5 is done again for D2's tasks after Fernando approves its revised plan.

## Documents

- [ ] **T001** · ADR-011 applied: the glossary, the migrations convention, the commands of `AGENTS.md` and the audit item; ADR-004's counter; the spec "In progress"
  - Layer and files: docs · `docs/architecture.md` (the three changed glossary rows and the five new ones of ADR-011 decision 1; the "Migrations" bullet of decision 3 in "Conventions"), `AGENTS.md` ("Commands": the changed `db:generate` row and the new `db:generate:custom` row of decision 2), `docs/security.md` (the audit item of decision 4), `docs/decisions/ADR-004-global-ids-and-deliveries.md` (decision 1, the counter only: "after spec 004 the highest are RF-147, E-127 and D145, so the next spec starts at RF-148 and E-128", dated, with Fernando's approval), `specs/004-players-in-several-teams/spec.md` (status from "Approved" to "In progress"). ADR-011 itself does not change: the approval commit set it to "Accepted".
  - Done when: every text is word for word as the accepted ADR-011; every name of rule 9 is in the glossary exactly once and in no code; the counter matches the highest RF, E and D defined in `specs/`; no other rule, principle or section changes; `node scripts/check-traceability.mjs` passes; `verify.sh` is green (no code changed).
  - Scenarios: phase 5.
  - Pending:

## D1 · Memberships in the database, nothing visible

Branch `004-players-in-several-teams-d1`. The database changes shape under the app of specs 001–003; no screen, text or behaviour the coach can see changes. Every test of specs 001–003 stays green (rule 4).

- [ ] **T002** · Data: the migrations run with foreign keys off, and the databases of before this spec as fixtures (RF-145, RF-146, E-122)
  - Layer and files: data and tests · `src/data/database.ts` (`PRAGMA foreign_keys = OFF` before `migrate`, `ON` after it, plan "Data"), `tests/support/test-database.ts` (the same order), tests in `src/data/database.test.ts` (with the expo-sqlite double of `tests/data/expo-sqlite-double.ts`: the order of the statements, foreign keys on after the open, a throw at each step closes the connection) and a new `tests/data/migration-foreign-keys.test.ts` (a toy schema in a temporary migrations folder, a parent with a cascading child and a migration that rebuilds the parent: with foreign keys on before the migrator the child rows are gone, with the new order they are all there; this proves the SQLite facts of `plan.md`, "What the sources say"); new fixtures `tests/support/pre-004-database.ts` (builds a database at the first schema, migration 0000 only, with the real-shaped data of `plan.md`, "Test strategy", written with parameterised SQL) and `tests/support/pre-004-team-codes.ts` (the text of the QR code of each fixture team as today's `readTeamShare` gives it, written once as literals and never regenerated); a guard test that today's code still gives those texts. `tests/support/` changes: full local Stryker run (rule 1). Before writing, the Implementer confirms in `node_modules/drizzle-orm/sqlite-core/dialect.js` that the installed migrator runs the pending migrations in one transaction, and writes it in the commit body.
  - Done when: the app and the test database migrate with foreign keys off and have them on afterwards; the toy-schema test shows the loss with the old order and none with the new one; the fixtures build a database at the first schema with every kind of row of "Test strategy"; the frozen codes equal what today's app gives for each fixture team (E-122, RF-146); every existing test is green; `verify.sh` is green.
  - Scenarios: phase 5.
  - Pending:

- [ ] **T003** · Data: expand: the `memberships` table, filled from every player by a data migration; the schema tests read the migrated database (RF-131, RF-145, E-122)
  - Layer and files: data · `src/data/schema.ts` (`memberships` as in `plan.md`, "Data"; `players` unchanged), `npm run db:generate` (migration 0001), `package.json` (the script `db:generate:custom` of ADR-011), `npm run db:generate:custom` (migration 0002, with only the `INSERT … SELECT` of `plan.md`), `src/data/migrations/` (the SQL files, the snapshots, the journal and `bundle.ts`, all generated); tests `tests/data/migration-sql.ts` and `migration-sql.test.ts` of spec 001 (they read the `CREATE TABLE` of each table from `sqlite_master` of a database migrated by every migration, instead of the joined text of the SQL files, and expect the six tables, the composite key, the two foreign keys with cascade and the index of `memberships`; rule 4), `tests/data/migrations-files.test.ts` (six tables; the new script runs `drizzle-kit generate --custom` and then the bundle script), and a new upgrade test `tests/data/migration-memberships.test.ts` (from `pre-004-database.ts`).
  - Done when: after the upgrade every player has exactly one membership, with their old `team_id` and `is_active`, and no membership exists without its player and team (E-122: the two Juan 7 are two players with one membership each); every other row of every table is unchanged; a new install runs the four migrations and has no membership; migration 0002 holds one `INSERT … SELECT` and nothing else (a test reads it); `npx drizzle-kit check` passes; the schema tests keep every assertion of spec 001 for the five old tables; `verify.sh` is green.
  - Scenarios: phase 5.
  - Pending: the repositories do not read or write `memberships` yet (T004); between T003 and T004 a new player has no membership, which no read uses.

- [ ] **T004** · Data: migrate: every read and write of a player goes through the memberships (RF-131, RF-132, RF-133, RF-140, RF-146, RF-147, E-116, E-117, E-123, E-124)
  - Layer and files: data and state · `src/data/player-repository.ts` (`createPlayer` writes the player and the membership in one transaction; `listPlayers` joins `memberships` and orders by player ID; `updatePlayer` and `setPlayerActive` take the team's ID; signatures of `plan.md`), `src/data/team-repository.ts` (`countTeamContents` counts the team's memberships), `src/data/team-import-repository.ts` (each imported player and their membership, one at a time, in the code's order), `src/data/call-up-repository.ts` (`createPlayerInMatch` with the membership, in its transaction), `src/state/squad-player-actions.ts` (passes the open team's ID); while `players.team_id` and `players.is_active` exist, the writes fill them too (plan, "While expanding"); tests in the existing repository and store test files and the fixtures of `tests/support/` that insert players with `team_id` (rule 4; `tests/support/` changes: full local Stryker run).
  - Done when: a team's players, their state and their order come from the memberships (a test that sets a membership inactive while `players.is_active` stays true sees the player deactivated in that team only: RF-133; a fixture membership in a second team shows the same name and number in both, and an edit made from one is seen from the other: RF-131, RF-132); «Nuevo jugador» and «Crear jugador nuevo» create a new player with one membership, separate from a player of another team with the same name and number (RF-140, E-116, E-117); an import creates new players with one membership each, in the code's order (RF-147, E-124); the code of a team whose player is deactivated there and active in another team carries them deactivated (E-123); an update through a team the player is not in changes nothing and returns `undefined`; every test of specs 001–003 is green; `verify.sh` is green.
  - Scenarios: phase 5.
  - Pending:

- [ ] **T005** · Data: contract: `players` without `team_id` and `is_active`, rebuilt with foreign keys off; deleting a team deletes only its players who are in no other team; the full upgrade (RF-141, RF-142, RF-145, RF-146, E-118, E-119, E-122)
  - Layer and files: data · `src/data/schema.ts` (`players` as in `plan.md`), `npm run db:generate` (migration 0003; its SQL in the commit body), `src/data/migrations/`, `src/data/records.ts` (unchanged shape; its comment says where `teamId` and `isActive` come from), the repositories of T004 without the writes to the old columns, `src/data/team-repository.ts` (`deleteTeam` as in `plan.md`, one transaction), tests `tests/data/migration-memberships.test.ts` (the full upgrade 0000 → 0003), a fast-check property of the upgrade on random old databases (with a generator in `tests/support/`; full local Stryker run), the schema tests of T003 (`players` has three columns), and `src/data/team-repository.delete.test.ts`.
  - Done when: after the full upgrade of every fixture and of random old databases, every row of `teams`, `matches`, `call_up_entries` and `marks` is the same, every player keeps `id`, `name` and `number`, the memberships hold the old team and state, `PRAGMA foreign_key_check` is empty and foreign keys are on (RF-145, E-122); the same upgrade with foreign keys on before the migrator loses the call-up entries (negative control); the codes of the fixture teams equal the frozen ones of T002 (RF-146); a migration made to throw halfway leaves the old database as it was and the open fails, so the start-up shows `db.openFailed` and «Reintentar», and a retry that works migrates (RF-145, RF-085); a new player's ID is above every ID in `players`, `memberships` and `call_up_entries`; deleting a team deletes its matches, their call-ups and marks, its memberships and its players who are in no other team, and keeps a player who is also in another team with their name, number, state there and call-up entries in that team's matches (E-118, E-119, with fixture memberships); no player is left without a membership (RF-141, RF-142); every test of specs 001–003 is green; `verify.sh` is green.
  - Scenarios: phase 5.
  - Pending:

- [ ] **T006** · Maestro: the update from the app of `main` keeps every team, player and match (RF-145, E-122)
  - Layer and files: e2e · `e2e/004-upgrade-seed.yaml` (run on a Release build of `main`: two teams with players, «00», a deactivated player, two separate Juan 7 in two teams, a match with a call-up, marks and an overtime, a player renamed after the match), `e2e/004-upgrade-check.yaml` (run on a Release build of the branch installed over it, without uninstalling: every team, player, state, match and mark as before; creating a player and deactivating one still work), `e2e/README.md` (the two rows and how to install one build over the other on each platform), static tests `tests/e2e/004-upgrade.test.ts`, `review.md` (the commits of both builds, the build type and the output).
  - Done when: both flows pass on the iPhone 17 simulator and on the Android phone emulator, with the build of `main` and then the branch's over it, and the output is in `review.md`; `verify.sh` is green.
  - Scenarios: phase 5.
  - Pending:

- [ ] **T007** · Device test of D1 on Fernando's iPhone (and iPad if it can be signed): the update over his real data (RF-145, RF-146, E-122)
  - Layer and files: by hand · `review.md` (each line, its result and the build's commit). With question 4 of `plan.md` answered first (a copy of the data or none).
  - Done when: Fernando installs D1 over the app on the iPhone and checks: every team in the list; in each team, every player with name, number and «Desactivado» as before; every match in «Partidos» and «Todos los partidos», with its call-up, its marks, overtimes and result; a new player, a deactivation and a reactivation work; «Borrar equipo» of a test team created for it counts as before and deletes it; «Compartir equipo» of a team gives a code that the other device imports with the same players (only if the iPad or another device with the app is at hand); closing and opening the app keeps everything; any failure is a finding `F-004-NN`.
  - Scenarios: phase 5 (`device` scenarios).
  - Pending:

- [ ] **T008** · D1 close: full verification, Codex and Security review, `summary.md` (D1) and the PR
  - Layer and files: docs · `review.md` (verification, Maestro of T006, device test of T007), `codex-review.md` (`scripts/review.sh specs/004-players-in-several-teams`), the Security audit in `review.md`, `summary.md` (section D1, with the explanation after running, "never install an older build over this one", and what D2 changes), the PR from `004-players-in-several-teams-d1` with `.github/pull_request_template.md`.
  - Done when: `FORCE_MUTATION=1 npm run verify` is green with its output in `review.md`; no blocking finding of Codex or Security is open; `summary.md` has the D1 section; the spec stays "In progress"; Fernando accepts the PR and it is merged with a merge commit.
  - Scenarios: phase 5 (`check` scenarios).
  - Pending:

**D1 checkpoint:** after updating, every team, player, deactivated player, match, call-up and mark is exactly as before, on the simulator, the emulator and Fernando's iPhone; a team's code is the same text as before; nothing new shows; deleting a team leaves no player in no team; a migration that fails deletes nothing.

## D2 · Players in several teams for the coach

Branch `004-players-in-several-teams-d2`. Before T009, the Planner reviews this part with the lessons of D1 and Fernando approves it again (ADR-004).

### The rules (domain)

- [ ] **T009** · Domain: the players of other teams that can be added, grouped by team (RF-135, RF-136, RF-137, E-102, E-110, E-111, E-112, E-117)
  - Layer and files: domain · `src/domain/other-team-players.ts` (new: `OtherTeamGroup`, `otherTeamGroups`), tests `src/domain/other-team-players.test.ts` and `src/domain/other-team-players.properties.test.ts` (new), a generator of teams and memberships in `tests/support/` (new; full local Stryker run).
  - Done when: E-110 gives the group «Alevín A» with Luis 00, Juan 7 and Bea 12 and the group «Cadete B» with Eva 10 and Juan 7, and lists neither Ana, Sara nor Pablo; a player already in the team is never listed (E-102); groups follow `compareTeams` and players `comparePlayers`; a team with nobody to add has no group; no group at all for E-111 cases 1 and 2 and one for case 3; a player deactivated in every other team is listed (E-112, D135); two separate Juan 7 are two entries (E-117); the properties of `plan.md`, "Test strategy", hold; coverage 100 % and no surviving mutant.
  - Scenarios: phase 5.
  - Pending:

- [ ] **T010** · Domain: a player's other teams, and what deleting a team deletes and keeps (RF-142, RF-143, RF-144, E-118, E-120, E-121, E-126, E-127)
  - Layer and files: domain · `src/domain/other-team-players.ts` (`alsoInTeams`), `src/domain/team-deletion.ts` (new: `TeamDeletion`, `teamDeletion`), tests `src/domain/also-in-teams.test.ts`, `src/domain/team-deletion.test.ts` and their properties (new). Full local Stryker run.
  - Done when: Juan in the three teams, seen from «Infantil B», is also in «Alevín A» and «Cadete B», in that order (E-126); Bea, only in «Alevín A», is in no other team (E-127); E-118 deletes 3 players and keeps 1, with 2 matches (E-120); E-121 deletes 0 and keeps 2, with 1 match; a team with no players deletes 0 and keeps 0; deactivated players count; `deletedPlayers + keptPlayers` is the team's number of players; coverage 100 % and no surviving mutant.
  - Scenarios: phase 5.
  - Pending:

**Domain checkpoint:** the choice lists exactly who can be added, grouped and sorted; a player's other teams and a deletion's counts are pure functions with every example of the spec.

### US1 and US2 · Add a player from another team, the same player in every team (P1)

- [ ] **T011** · Data: put existing players into a team, all or none; every player of every team; a shared player through the existing stores (RF-131, RF-132, RF-133, RF-134, RF-137, RF-138, E-101, E-103, E-104, E-105, E-106, E-107, E-108, E-109, E-113, E-115, E-124)
  - Layer and files: data and state · `src/data/membership-repository.ts` (new: `listAllTeamPlayers`, `addMemberships`), tests `src/data/membership-repository.test.ts` and `.failures.test.ts` (new), and state tests that make a player shared with `addMemberships` and use the existing stores: `src/state/squad-store.shared.test.ts`, `src/state/new-match-draft.shared.test.ts` and `src/state/match-session-store.shared.test.ts` (new).
  - Done when: `addMemberships` puts the players into the team, active whatever their state elsewhere, and returns them (RF-137, E-112's data); a player already in the team, one given twice, one that does not exist and a team that does not exist each throw and write nothing, also when they are the last of the list (RF-138, D141 d, E-113); `listAllTeamPlayers` gives one row per membership in team then player order; with Juan in three teams, a rename from «Cadete B» shows in all three and re-sorts each (E-103), M1 keeps Juan 7 and M2 and a new match show the new data (E-104); deactivating in «Alevín A» leaves him active in the others, out of «Alevín A»'s new matches and call-up offers and in «Infantil B»'s (E-105, E-106); the repeated-number warning appears and disappears per team (E-107, E-108, E-109, E-124); the added players are in the team's new call-ups and can be added to its saved matches (E-101, E-115); `verify.sh` is green.
  - Scenarios: phase 5.
  - Pending: the state tests of this task need no new state code: the stores of specs 001–003 already work per team once the data are (D1). They are here because they cannot be written before `addMemberships` exists, so they start red with it. If phase 5 finds that the task does not fit in three hours, the Planner splits it before phase 6 (the data function and its data tests first, then the state tests written in the same red step against it), with Fernando's approval recorded in "Deviations".

- [ ] **T012** · State: the open team knows its players' other teams and whether «Añadir de otro equipo» can show (RF-135, RF-139, RF-144, E-111, E-115, E-126, E-127)
  - Layer and files: state · `src/state/squad-team-memberships.ts` (new: the read and the two values), `src/state/squad-store.ts` (`alsoIn`, `canAddFromAnotherTeam` in the type and in `openTeam`; rule 7), tests `src/state/squad-store.memberships.test.ts` and `.failures.test.ts` (new).
  - Done when: `openTeam` fills `alsoIn` with the other teams of each shared player, sorted (E-126), and leaves out players who are only in this team (E-127); `canAddFromAnotherTeam` is false in E-111 cases 1 and 2, true in case 3 after the new player, and true for a new empty team when another team has players (E-115, RF-139); a failing read gives the `notFound` of today; `addPlayer` changes neither value; `squad-store.ts` stays under 250 lines; `verify.sh` is green.
  - Scenarios: phase 5.
  - Pending:

- [ ] **T013** · State: deleting a team: what the confirmation counts, and the shared players kept (RF-142, RF-143, E-118, E-119, E-120, E-121)
  - Layer and files: state and data · `src/state/squad-team-deletion.ts` (`teamContents` returns `TeamDeletion | null`), `src/state/squad-store.ts` (the type), `src/data/team-repository.ts` (`countTeamMatches` in place of `countTeamContents`), tests `src/state/squad-store.team-delete.test.ts` and the deletion tests of spec 001 that read `players` from `teamContents` (rule 4).
  - Done when: `teamContents` gives E-120's 3 deleted, 1 kept and 2 matches, E-121's 0, 2 and 1, and null for an unknown team or a failing read; after `deleteTeam`, Juan is in «Infantil B» as before and M2 is unchanged (E-118, E-119); on random data the deleted count equals the players that disappear; `verify.sh` is green.
  - Scenarios: phase 5.
  - Pending:

- [ ] **T014** · State: the squad store's `addFromAnotherTeam`: read first, all or none, the open team updated once (RF-137, RF-138, E-101, E-113, E-115)
  - Layer and files: state · `src/state/squad-add-from-another-team.ts` (new), `src/state/squad-store.ts` (the wiring; rule 7), tests `src/state/squad-store.add-from-another-team.test.ts` and `.failures.test.ts` (new).
  - Done when: adding Ana and Juan to «Mini C» puts them in `players`, active and sorted, in one notification, and updates `alsoIn` and `canAddFromAnotherTeam` (E-115, E-101); a new store on the same database sees them; an empty list, a repeated ID or no open team is `unchanged` and writes nothing; the read before the write and the write each throwing give `saveFailed` with memory and disk as before (E-113, rule 2); `verify.sh` is green.
  - Scenarios: phase 5.
  - Pending:

- [ ] **T015** · State: the choice store: the groups, choosing by player, «Añadir» once, a failure that keeps the choice (RF-136, RF-138, E-110, E-113, E-114)
  - Layer and files: state · `src/state/add-from-another-team-store.ts` (new: `AddFromAnotherTeamState`, `AddFromAnotherTeamStore`, `createAddFromAnotherTeam`), `src/state/app-stores.ts` (`newAddFromAnotherTeam`), tests `src/state/add-from-another-team-store.test.ts`, `.failures.test.ts` and `.properties.test.ts` (new).
  - Done when: a new store is `loading`; `load` gives `choosing` with E-110's groups, or `notFound` on a failing read or an unknown team (question 7 of `plan.md`); `toggle` of Juan marks him in both groups and again unmarks him (E-110); `confirm` with nothing chosen does nothing; `confirm` saves once, a second call in the same tick does nothing (D141 c), and gives `saved` (D141 a); a failed save keeps `choosing`, the chosen players and `saveFailed: true`, which the next `confirm` clears (D141 b, E-113); a store dropped without `confirm` leaves the database as it was (E-114); `verify.sh` is green.
  - Scenarios: phase 5.
  - Pending:

- [ ] **T016** · UI: the grouped list of players to choose, read as checkboxes (RF-136, E-110, E-117)
  - Layer and files: UI · `src/ui/other-team-player-list.tsx` (new: `OtherTeamPlayerList`, plan "Interface and navigation"), tests `src/ui/other-team-player-list.test.tsx` (new).
  - Done when: one section per group with the team's name as a header (`accessibilityRole="header"`); each row shows number and name, is a `checkbox` with `accessibilityState.checked` true or false, draws a mark when chosen, and is at least 44 points high; pressing a row calls `onToggle` with the player's ID; the same player in two groups has two rows with different keys and the same state (E-110); two separate Juan 7 are two rows with different IDs (E-117); no text outside the data; `verify.sh` is green.
  - Scenarios: phase 5.
  - Pending:

- [ ] **T017** · App: the screen «Jugadores de otros equipos»: choose, «Añadir», back to the team; a failed save; leaving adds nothing (RF-136, RF-138, E-110, E-113, E-114, E-115, E-117)
  - Layer and files: app · `src/app/teams/[teamId]/add-from-another-team.tsx` (new route), `src/app/_layout.tsx` (its title), `src/i18n/es.json` (`addFromAnotherTeam.title`, `addFromAnotherTeam.confirm`), tests `tests/app/add-from-another-team.test.tsx`, `.failures.test.tsx` and `.layout.test.tsx` (new).
  - Done when: the screen is titled «Jugadores de otros equipos» and shows E-110's groups; «Añadir» is disabled and read as unavailable while nothing is chosen; choosing Juan and Eva and pressing «Añadir» goes back to the team screen, which shows them (E-115); a failed save shows «No se ha podido guardar el cambio. Inténtalo de nuevo.» with Juan and Eva still marked, and two quick presses save once (E-113); the header back button and Android Back (the double of spec 002) add nothing (E-114); an unknown team or a failing read shows `NotFound`; the four sizes of rule 6 render the list and the button; `verify.sh` is green.
  - Scenarios: phase 5.
  - Pending:

- [ ] **T018** · App: «Añadir de otro equipo» in the «Jugadores» header of the team screen; «Nuevo jugador» and «Crear jugador nuevo» unchanged (RF-135, RF-139, RF-140, E-101, E-111, E-115, E-116, E-117)
  - Layer and files: app and UI · `src/ui/team-sections.tsx` (`onAddFromAnotherTeam` of `TeamSectionHeader`), `src/app/teams/[teamId]/index.tsx` (passes it while `canAddFromAnotherTeam`, with the double-press guard), `src/i18n/es.json` (`team.addFromAnotherTeam`), tests `tests/app/team-add-from-another-team.test.tsx` (new) and the chrome lists of `tests/support/team-screen.ts` and `team-matches.ts` (one entry each, as T010 of spec 003 did; rule 4).
  - Done when: the button shows in the «Jugadores» header only while another team has someone who is not in this team, the same whether the team has players or none (E-111, its three cases); it opens the choice screen once on a double press; a new team opened from the list of teams shows it (E-115, RF-139); E-101 end to end through the screens; the new-team form, «Nuevo jugador» and «Crear jugador nuevo» offer no player of another team and create a new separate player (RF-140, E-116, E-117); the other actions keep their places; `verify.sh` is green.
  - Scenarios: phase 5.
  - Pending:

**US1 and US2 checkpoint:** from a team's screen, «Añadir de otro equipo» adds players of other teams in one go, active, sorted, in the team's new call-ups; a failed save adds nothing and says so; leaving adds nothing; a shared player's name and number change everywhere and their state and warnings are per team.

### US3 and US4 · Delete a team without losing players, know that a player is in several teams (P1, P2)

- [ ] **T019** · App: the player's screen: «También en», the note on the fields, «Solo se desactiva en este equipo.», and no removal (RF-141, RF-144, E-125, E-126, E-127)
  - Layer and files: app and UI · `src/ui/player-teams-note.tsx` (new: `PlayerTeamsNote`), `src/ui/player-actions.tsx` (`shared`), `src/ui/player-form.tsx` (a `header` slot, only if needed: plan "Interface and navigation"), `src/app/teams/[teamId]/players/[playerId].tsx`, `src/i18n/es.json` (`player.alsoIn`, `player.sharedEditNote`, `confirm.deactivatePlayer.onlyThisTeam`), tests `tests/app/player-shared.test.tsx` (new) and the existing tests of the player screen.
  - Done when: Juan opened from «Infantil B» shows «También en: Alevín A, Cadete B» and «El nombre y el dorsal se cambian en todos sus equipos.», saving asks nothing more, and Bea shows neither (E-126); Juan's deactivation message ends with «Solo se desactiva en este equipo.» and Bea's is as today (E-127); neither screen has an action to remove or delete the player, and after deactivating Juan in «Infantil B» he is listed there as deactivated and active in «Alevín A» (E-125); `verify.sh` is green.
  - Scenarios: phase 5.
  - Pending:

- [ ] **T020** · App: the team deletion confirmation counts the players deleted and says that the shared ones stay (RF-142, RF-143, E-118, E-120, E-121)
  - Layer and files: UI and app · `src/ui/team-delete-actions.tsx`, `src/app/teams/[teamId]/edit.tsx`, `src/i18n/es.json` (`confirm.deleteTeam.sharedPlayers`, `confirm.deleteTeam.messageNoPlayers`), tests `tests/app/edit-team-delete-shared.test.tsx` (new) and the deletion tests of spec 001 whose empty team reads today's text (rule 4; question 3 of `plan.md`).
  - Done when: E-120 reads «Se borrarán también sus 3 jugadores y sus 2 partidos. No se puede deshacer. Los jugadores que también están en otros equipos seguirán en ellos.»; E-121 reads «Se borrarán también su partido. No se puede deshacer. Los jugadores que también están en otros equipos seguirán en ellos.», and with no match «Se borrarán también sus 0 partidos. No se puede deshacer. Los jugadores…» (D145); a team with no shared player reads as RF-015, except a team with no players, which reads as question 3 decides; confirming deletes as E-118; the confirmation still closes only with its buttons; `verify.sh` is green.
  - Scenarios: phase 5.
  - Pending:

**US3 and US4 checkpoint:** deleting a team says what it deletes and keeps every player who is in another team; a player's screen names their other teams and warns that the name and number change in all of them; deactivating a shared player says it is only in this team.

### US5 and the close · Keep what I have and share as before (P1)

- [ ] **T021** · Docs: dated notes in the closed specs 001 and 003 (D138 A)
  - Layer and files: docs · `specs/001-planificador-v1/spec.md` (a note dated on the day of the commit at the end of RF-015, RF-018, RF-020, RF-021, RF-022, RF-023, RF-024, RF-030, RF-032 and RF-069, in the form of spec 002's notes, such as "(2026-12-03) Spec 002 (RF-101, D65): …", each pointing to the requirement of spec 004 that changes how it is read, as "Changes to spec 001" words it), `specs/003-share-team-qr/spec.md` (the same at the end of RF-114 and RF-124), a row in the "Change history" of each spec. Both specs stay "Closed"; no requirement, example or ID is removed or changed. A medium change to specs 001 and 003, planned and approved with this spec (D138 A).
  - Done when: the twelve notes are there and point to the right RF of spec 004; `git diff` shows only the notes and the history rows; `node scripts/check-traceability.mjs` passes (the specs are still checked in full); `verify.sh` is green.
  - Scenarios: phase 5 (`check` scenarios).
  - Pending:

- [ ] **T022** · Maestro: adding from another team, a shared player, deleting a team with a shared player (RF-131, RF-132, RF-133, RF-135, RF-136, RF-138, RF-142, RF-143, RF-144, E-101, E-103, E-105, E-114, E-118, E-120, E-126)
  - Layer and files: e2e · `e2e/004-add-from-another-team.yaml`, `e2e/004-shared-player.yaml`, `e2e/004-delete-shared-team.yaml`, `e2e/README.md` (three rows), static tests `tests/e2e/004-*.test.ts`, `review.md` (commit, build type and output).
  - Done when: the three flows pass on the iPhone 17 simulator and the Android phone emulator, Release builds, with the output in `review.md`; the flows of specs 001–003 that touch teams and players (`us1-teams-and-players`, `us7-squad`, `003-share`) pass again; `verify.sh` is green.
  - Scenarios: phase 5.
  - Pending:

- [ ] **T023** · Device test on the iPhone (and the iPad, if it can be signed): the whole feature with real data (RF-131, RF-133, RF-135, RF-136, RF-138, RF-142, RF-143, RF-144, RF-146, RF-147, E-101, E-105, E-110, E-118, E-123, E-126)
  - Layer and files: by hand · `review.md` (each line, result and the build's commit).
  - Done when: on Fernando's iPhone, with his teams: «Añadir de otro equipo» shows only where it should; the choice groups by team, VoiceOver reads each row as a checkbox with its state and the team names as headers, and «Añadir» as unavailable with nothing chosen; adding two players and then editing one from his other team changes both; deactivating in one team leaves the other; «Borrar equipo» of a test team with a shared player says the sentence and keeps him; the player's screen says «También en»; sharing a team with a shared player gives a code another device imports as new players (only if one is at hand); landscape and portrait; any failure is a finding `F-004-NN`.
  - Scenarios: phase 5 (`device` scenarios).
  - Pending:

- [ ] **T024** · Full verification, Codex and Security review, `summary.md` and status "Closed"
  - Layer and files: docs · `review.md`, `codex-review.md` (`scripts/review.sh specs/004-players-in-several-teams`), the Security audit, `summary.md` (section D2 and the whole spec), `spec.md` (status "Closed"), the PR from `004-players-in-several-teams-d2`.
  - Done when: `FORCE_MUTATION=1 npm run verify` is green with its output; `node scripts/check-traceability.mjs` passes with the spec "Closed", so every RF-131–RF-147 and E-101–E-127 has a test; no blocking finding is open; `summary.md` is complete; Fernando accepts the result and the PR is merged with a merge commit.
  - Scenarios: phase 5 (`check` scenarios).
  - Pending:

**US5 checkpoint:** after both deliveries every team, player and match of before is as it was; a team's code is the same as before for an unchanged team and carries each player's state in that team; an import creates new players; the closed specs point to this one.
