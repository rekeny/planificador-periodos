// T007 (S13), kept true by T009: the test helpers that write a player leave each player with their
// membership, as the repositories do (RF-131, RF-133, RF-140, RF-147). A helper that wrote only the
// player would leave a team with players and no membership, and every later test would read a false
// picture. Since T009 a deactivation writes the membership only, as `players` has no state. Rows are
// made with raw SQL where the test is about a deactivation, so the file does not depend on the
// repositories it sits beside.
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/data/database-types";
import { deactivatePlayer } from "../support/match-session-call-up";
import { deactivate } from "../support/new-match-fixtures";
import { deactivateDirectly } from "../support/player-screen";
import { addPlayerDirectly } from "../support/edit-team-delete";
import { createTestDatabase } from "../support/test-database";
import { expectMirror, membershipTriples } from "./membership-mirror";
import { addPlayer, addTeam, counts, failureOf } from "./schema-fixtures";

/** A team with two players and their memberships, written with raw SQL: the state before a raw deactivation. */
function rawTeam(): {
  db: AppDatabase;
  team: number;
  juan: number;
  ana: number;
} {
  const db = createTestDatabase();
  db.run(sql`insert into teams (name, default_format) values ('Alevín A', 6)`);
  const team = 1;
  db.run(
    sql`insert into players (name, number) values ('Juan', '7'), ('Ana', '4')`,
  );
  db.run(
    sql`insert into memberships (team_id, player_id, is_active) values (1, 1, 1), (1, 2, 1)`,
  );
  return { db, team, juan: 1, ana: 2 };
}

describe("test helpers, addPlayer of schema-fixtures", () => {
  it("RF-131 RF-140: addPlayer writes the player and one membership with the team, active by default", () => {
    const db = createTestDatabase();
    const team = addTeam(db);
    const id = addPlayer(db, team);
    expect(membershipTriples(db)).toEqual([
      { team_id: team, player_id: id, is_active: 1 },
    ]);
    expectMirror(db, 1);
  });

  it("RF-133 RF-140: addPlayer with { isActive: false } writes the membership inactive too, and the next player is active", () => {
    const db = createTestDatabase();
    const team = addTeam(db);
    const eva = addPlayer(db, team, {
      name: "Eva",
      number: "00",
      isActive: false,
    });
    const ana = addPlayer(db, team, { name: "Ana", number: "8" });
    expect(membershipTriples(db)).toEqual([
      { team_id: team, player_id: eva, is_active: 0 },
      { team_id: team, player_id: ana, is_active: 1 },
    ]);
    expectMirror(db, 2);
  });

  it("RF-131 RF-082: addPlayer is one transaction: a failing membership leaves no player row", () => {
    const db = createTestDatabase();
    const team = addTeam(db);
    db.run(
      sql`create trigger refuse_membership before insert on memberships begin select raise(abort, 'disk full'); end`,
    );
    expect(failureOf(() => addPlayer(db, team))).toMatch(/disk full/);
    expect(counts(db).players).toBe(0);
  });
});

describe("test helpers, the raw writes of the support files", () => {
  it("RF-131 RF-147: addPlayerDirectly of edit-team-delete writes the player and their membership in the team", () => {
    const db = createTestDatabase();
    const team = addTeam(db);
    addPlayerDirectly(db, team);
    expect(membershipTriples(db)).toEqual([
      { team_id: team, player_id: 1, is_active: 1 },
    ]);
    expectMirror(db, 1);
  });

  it.each([
    ["deactivatePlayer of match-session-call-up", deactivatePlayer],
    ["deactivate of new-match-fixtures", deactivate],
    ["deactivateDirectly of player-screen", deactivateDirectly],
  ])(
    "RF-133: %s deactivates the player in their membership, and only that player, and writes nothing in players",
    (_name, helper) => {
      const { db, juan, ana, team } = rawTeam();
      const playersBefore = db.all(sql`select * from players order by id`);
      helper(db, juan);
      expect(db.all(sql`select * from players order by id`)).toEqual(
        playersBefore,
      );
      expect(membershipTriples(db)).toEqual([
        { team_id: team, player_id: juan, is_active: 0 },
        { team_id: team, player_id: ana, is_active: 1 },
      ]);
      expectMirror(db, 2);
      helper(db, juan);
      expect(membershipTriples(db)[0]?.is_active).toBe(0);
    },
  );
});
