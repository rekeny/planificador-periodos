// T006 (RF-131): what the schema of `memberships` does at run time, on the migrated in-memory
// database. The key refuses the same player twice in a team, the foreign keys refuse a missing team
// and a missing player, and deleting a player or a team deletes their memberships. Rows are written
// with raw SQL, so the file does not depend on the columns of `players`; T009 changed its last test, since a raw delete of a team no longer deletes its players.
import { sql } from "drizzle-orm";
import {
  FOREIGN_KEY_FAILED,
  UNIQUE_FAILED,
  addEntry,
  addMark,
  addMatch,
  addPlayer,
  addTeam,
  counts,
  failureOf,
  membershipCount,
  openDatabase,
} from "../../tests/data/schema-fixtures";
import type { Db } from "../../tests/data/schema-fixtures";

/** Puts a player in a team; harmless when `addPlayer` has already written that membership (T007). */
function putIn(db: Db, teamId: number, playerId: number, active = 1): void {
  db.run(
    sql`insert or ignore into memberships (team_id, player_id, is_active) values (${teamId}, ${playerId}, ${active})`,
  );
}

function membershipRows(db: Db) {
  return db.all<{ team_id: number; player_id: number; is_active: number }>(
    sql`select team_id, player_id, is_active from memberships order by team_id, player_id`,
  );
}

describe("memberships, the index", () => {
  // S10
  it("RF-131: memberships has the index memberships_player_id_idx on player_id, and looking a player up by ID uses it", () => {
    const db = openDatabase();
    const indexes = db.all<{ name: string; unique: number }>(
      sql`select name, "unique" from pragma_index_list('memberships')`,
    );
    expect(indexes).toContainEqual({
      name: "memberships_player_id_idx",
      unique: 0,
    });
    expect(
      db.all<{ name: string }>(
        sql`select name from pragma_index_info('memberships_player_id_idx')`,
      ),
    ).toEqual([{ name: "player_id" }]);

    const plan = db
      .all<{ detail: string }>(
        sql`explain query plan select team_id from memberships where player_id = ${1}`,
      )
      .map((row) => row.detail)
      .join("\n");

    expect(plan).toContain("memberships_player_id_idx");
  });
});

describe("memberships, keys and foreign keys at run time", () => {
  // S13
  it("RF-131: the primary key refuses the same player twice in a team, and the first row stays", () => {
    const db = openDatabase();
    const team = addTeam(db);
    const player = addPlayer(db, team);
    putIn(db, team, player);

    const failure = failureOf(() =>
      db.run(
        sql`insert into memberships (team_id, player_id, is_active) values (${team}, ${player}, ${1})`,
      ),
    );

    expect(failure).toMatch(UNIQUE_FAILED);
    expect(failure).toContain("memberships");
    expect(membershipRows(db)).toEqual([
      { team_id: team, player_id: player, is_active: 1 },
    ]);
  });

  // S13
  it("RF-131: the same player can be in two teams, once in each", () => {
    const db = openDatabase();
    const [one, two] = [addTeam(db), addTeam(db, { name: "Otro" })];
    const player = addPlayer(db, one);
    putIn(db, one, player);

    db.run(
      sql`insert into memberships (team_id, player_id, is_active) values (${two}, ${player}, ${0})`,
    );

    expect(membershipRows(db)).toEqual([
      { team_id: one, player_id: player, is_active: 1 },
      { team_id: two, player_id: player, is_active: 0 },
    ]);
  });

  // S13
  it.each([
    ["a missing team", (team: number, player: number) => [team + 100, player]],
    [
      "a missing player",
      (team: number, player: number) => [team, player + 100],
    ],
  ])("RF-131: the foreign keys refuse a membership of %s", (_name, ids) => {
    const db = openDatabase();
    const team = addTeam(db);
    const player = addPlayer(db, team);
    putIn(db, team, player);
    const before = membershipRows(db);
    const [teamId, playerId] = ids(team, player);

    const failure = failureOf(() =>
      db.run(
        sql`insert into memberships (team_id, player_id, is_active) values (${teamId}, ${playerId}, ${1})`,
      ),
    );

    expect(failure).toMatch(FOREIGN_KEY_FAILED);
    expect(membershipRows(db)).toEqual(before);
  });
});

describe("memberships, deleting a player or a team", () => {
  // S13
  it("RF-131: deleting a player removes their memberships, call-up entries and marks, and nothing of the other player", () => {
    const db = openDatabase();
    const [one, two] = [addTeam(db), addTeam(db, { name: "Otro" })];
    const gone = addPlayer(db, one, { name: "Gone" });
    const kept = addPlayer(db, one, { name: "Kept" });
    for (const team of [one, two]) putIn(db, team, gone);
    putIn(db, one, kept);
    const match = addMatch(db, one);
    for (const player of [gone, kept]) {
      addMark(db, addEntry(db, match, player));
    }

    db.run(sql`delete from players where id = ${gone}`);

    expect(membershipRows(db)).toEqual([
      { team_id: one, player_id: kept, is_active: 1 },
    ]);
    expect(counts(db)).toMatchObject({
      players: 1,
      call_up_entries: 1,
      marks: 1,
      matches: 1,
    });
  });

  // S13
  it("RF-131: deleting a team removes its memberships and keeps the memberships of the other team", () => {
    const db = openDatabase();
    const [one, two] = [addTeam(db), addTeam(db, { name: "Otro" })];
    const first = addPlayer(db, one);
    const second = addPlayer(db, two);
    putIn(db, one, first);
    putIn(db, two, second);

    db.run(sql`delete from teams where id = ${one}`);

    expect(membershipRows(db)).toEqual([
      { team_id: two, player_id: second, is_active: 1 },
    ]);
    expect(membershipCount(db)).toBe(1);
  });

  // S13 (T009: the cascade from players.team_id is gone with the column)
  it("RF-131: a raw delete of a team removes its memberships and leaves the player rows, which are then in no team", () => {
    const db = openDatabase();
    const team = addTeam(db);
    const player = addPlayer(db, team);
    putIn(db, team, player);

    db.run(sql`delete from teams where id = ${team}`);

    expect(counts(db).players).toBe(1);
    expect(membershipCount(db)).toBe(0);
  });
});
