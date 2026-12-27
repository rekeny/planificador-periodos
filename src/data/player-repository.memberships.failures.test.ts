// T007: sequences of state and a write that fails (RF-082, RF-131, RF-133, RF-140). Failures are
// real SQLite triggers; nothing is mocked.
import { sql } from "drizzle-orm";
import { createPlayer } from "@/data/player-repository";
import {
  activeTo,
  refuse,
  twoTeams,
} from "../../tests/data/membership-fixtures";
import {
  expectMirror,
  membershipTriples,
  playerIds,
} from "../../tests/data/membership-mirror";
import { counts, failureOf } from "../../tests/data/schema-fixtures";
import { dumpOf } from "../../tests/support/team-share-fixtures";

describe("player repository, sequences of state", () => {
  // S11
  it("RF-133: deactivate, reactivate, deactivate: the membership holds after each step and each step returns its own state", () => {
    const { db, alevin } = twoTeams();
    const juan = createPlayer(db, {
      teamId: alevin,
      name: "Juan",
      number: "7",
    });
    expectMirror(db, 1);
    for (const next of [false, true, false]) {
      expect(activeTo(db, alevin, juan.id, next)?.isActive).toBe(next);
      expect(membershipTriples(db)[0]?.is_active).toBe(next ? 1 : 0);
      expectMirror(db, 1);
    }
  });

  // S11
  it("RF-133: setting the state a player already has changes nothing, and an unknown player returns undefined and writes no membership", () => {
    const { db, alevin } = twoTeams();
    const juan = createPlayer(db, {
      teamId: alevin,
      name: "Juan",
      number: "7",
    });
    expectMirror(db, 1);
    const before = dumpOf(db);
    expect(activeTo(db, alevin, juan.id, true)).toEqual(juan);
    expect(dumpOf(db)).toEqual(before);
    expect(activeTo(db, alevin, juan.id + 100, false)).toBeUndefined();
    expect(activeTo(db, alevin, 0, true)).toBeUndefined();
    expect(dumpOf(db)).toEqual(before);
  });

  // S12
  it("RF-131: after createPlayer, a raw delete of the team leaves no membership of it and an empty foreign_key_check; the other team keeps its own, and the player rows stay (deleting them is deleteTeam's)", () => {
    const { db, alevin, infantil } = twoTeams();
    const juan = createPlayer(db, {
      teamId: alevin,
      name: "Juan",
      number: "7",
    });
    const ana = createPlayer(db, {
      teamId: infantil,
      name: "Ana",
      number: "4",
    });
    expectMirror(db, 2);
    db.run(sql`delete from teams where id = ${alevin}`);
    expect(membershipTriples(db)).toEqual([
      { team_id: infantil, player_id: ana.id, is_active: 1 },
    ]);
    expect(playerIds(db)).toEqual([juan.id, ana.id]);
    expect(db.all(sql`pragma foreign_key_check`)).toEqual([]);
  });
});

describe("player repository, a write that fails leaves neither row", () => {
  // S14
  it("RF-082 RF-131: a failing insert of the membership makes createPlayer throw and leaves no player; the next createPlayer works and its ID goes on", () => {
    const { db, alevin } = twoTeams();
    const first = createPlayer(db, {
      teamId: alevin,
      name: "Ana",
      number: "1",
    });
    const before = dumpOf(db);
    refuse(db, "insert", "memberships");
    expect(
      failureOf(() =>
        createPlayer(db, { teamId: alevin, name: "Juan", number: "7" }),
      ),
    ).toMatch(/disk full/);
    expect(counts(db).players).toBe(1);
    expect(dumpOf(db)).toEqual(before);
    db.run(sql`drop trigger refuse_insert_memberships`);
    const next = createPlayer(db, {
      teamId: alevin,
      name: "Juan",
      number: "7",
    });
    expect(next.id).toBe(first.id + 1);
    expectMirror(db, 2);
  });

  // S14
  it("RF-082 RF-131: a failing insert of the player leaves no membership; the next createPlayer works and its ID goes on", () => {
    const { db, alevin } = twoTeams();
    const first = createPlayer(db, {
      teamId: alevin,
      name: "Ana",
      number: "1",
    });
    const before = dumpOf(db);
    refuse(db, "insert", "players");
    expect(
      failureOf(() =>
        createPlayer(db, { teamId: alevin, name: "Juan", number: "7" }),
      ),
    ).toMatch(/disk full/);
    expect(dumpOf(db)).toEqual(before);
    db.run(sql`drop trigger refuse_insert_players`);
    expect(
      createPlayer(db, { teamId: alevin, name: "Juan", number: "7" }).id,
    ).toBe(first.id + 1);
    expectMirror(db, 2);
  });

  // S17
  it("RF-082 RF-133: a failing update of the membership makes setPlayerActive throw and leaves the membership as it was", () => {
    const { db, alevin } = twoTeams();
    const juan = createPlayer(db, {
      teamId: alevin,
      name: "Juan",
      number: "7",
    });
    const before = dumpOf(db);
    refuse(db, "update", "memberships");
    expect(failureOf(() => activeTo(db, alevin, juan.id, false))).toMatch(
      /disk full/,
    );
    expect(dumpOf(db)).toEqual(before);
    db.run(sql`drop trigger refuse_update_memberships`);
    expect(activeTo(db, alevin, juan.id, false)?.isActive).toBe(false);
    expectMirror(db, 1);
  });

  // S17
  it("RF-082 RF-133: setPlayerActive writes the membership only: a failing update of players does not stop it, and the player row is not touched", () => {
    const { db, alevin } = twoTeams();
    const juan = createPlayer(db, {
      teamId: alevin,
      name: "Juan",
      number: "7",
    });
    expectMirror(db, 1);
    const playersBefore = db.all(sql`select * from players`);
    refuse(db, "update", "players");
    expect(activeTo(db, alevin, juan.id, false)?.isActive).toBe(false);
    expect(membershipTriples(db)).toEqual([
      { team_id: alevin, player_id: juan.id, is_active: 0 },
    ]);
    expect(db.all(sql`select * from players`)).toEqual(playersBefore);
    expectMirror(db, 1);
  });

  // S19
  it("RF-140 RF-082: createPlayer for a team that does not exist throws from the foreign key and writes neither player nor membership; the next one is saved with its membership", () => {
    const { db, alevin } = twoTeams();
    expect(
      failureOf(() =>
        createPlayer(db, { teamId: alevin + 99, name: "Ghost", number: "1" }),
      ),
    ).toMatch(/FOREIGN KEY constraint failed/);
    expectMirror(db, 0);
    createPlayer(db, { teamId: alevin, name: "Ana", number: "7" });
    expectMirror(db, 1);
  });
});
