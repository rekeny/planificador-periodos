// T007: createPlayerInMatch writes the player, their membership and their call-up entry in one
// transaction (RF-140, E-116, RF-082). Failures are real SQLite triggers; nothing is mocked.
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/data/database-types";
import { createPlayerInMatch } from "@/data/call-up-repository";
import { createMatch } from "@/data/match-repository";
import { createPlayer } from "@/data/player-repository";
import { createTeam } from "@/data/team-repository";
import { matchValues } from "../../tests/data/match-fixtures";
import {
  expectMirror,
  membershipTriples,
} from "../../tests/data/membership-mirror";
import { counts, failureOf } from "../../tests/data/schema-fixtures";
import { dumpOf } from "../../tests/support/team-share-fixtures";
import { createTestDatabase } from "../../tests/support/test-database";

/** «Alevín A» with Juan 7, and «Infantil B» with a match and no call-up. */
function device() {
  const db = createTestDatabase();
  const alevin = createTeam(db, {
    name: "Alevín A",
    category: null,
    defaultFormat: 6,
  }).id;
  const infantil = createTeam(db, {
    name: "Infantil B",
    category: null,
    defaultFormat: 6,
  }).id;
  const juanOfAlevin = createPlayer(db, {
    teamId: alevin,
    name: "Juan",
    number: "7",
  });
  const matchId = createMatch(db, matchValues(infantil), []).id;
  return { db, alevin, infantil, juanOfAlevin, matchId };
}

function refuse(db: AppDatabase, table: string): void {
  db.run(
    sql.raw(
      `create trigger refuse_${table} before insert on ${table} begin select raise(abort, 'disk full'); end`,
    ),
  );
}

describe("call-up repository, a new player in a match has their membership", () => {
  // S2
  it("RF-140 E-116: creating Juan 7 in «Infantil B» makes a new player with one membership there and one call-up entry; the Juan 7 of «Alevín A» is unchanged", () => {
    const { db, alevin, infantil, juanOfAlevin, matchId } = device();
    const juanRow = () =>
      db.all(sql`select * from players where id = ${juanOfAlevin.id}`);
    const before = juanRow();
    const { player, entry } = createPlayerInMatch(db, matchId, {
      teamId: infantil,
      name: "Juan",
      number: "7",
    });
    expect(player.id).not.toBe(juanOfAlevin.id);
    expect(entry).toMatchObject({ matchId, playerId: player.id });
    expect(membershipTriples(db)).toEqual([
      { team_id: alevin, player_id: juanOfAlevin.id, is_active: 1 },
      { team_id: infantil, player_id: player.id, is_active: 1 },
    ]);
    expectMirror(db, 2);
    expect(juanRow()).toEqual(before);
    expect(before).toHaveLength(1);
    expect(counts(db)).toMatchObject({ players: 2, call_up_entries: 1 });
  });

  // S15
  it("RF-082 RF-140: a failing call-up entry makes createPlayerInMatch throw and leaves no player and no membership; the next one works", () => {
    const { db, infantil, matchId } = device();
    const before = dumpOf(db);
    refuse(db, "call_up_entries");
    expect(
      failureOf(() =>
        createPlayerInMatch(db, matchId, {
          teamId: infantil,
          name: "Ana",
          number: "4",
        }),
      ),
    ).toMatch(/disk full/);
    expect(dumpOf(db)).toEqual(before);
    db.run(sql`drop trigger refuse_call_up_entries`);
    createPlayerInMatch(db, matchId, {
      teamId: infantil,
      name: "Ana",
      number: "4",
    });
    expectMirror(db, 2);
    expect(counts(db).call_up_entries).toBe(1);
  });

  // S15
  it("RF-082 RF-140: a failing membership makes createPlayerInMatch throw and leaves no player and no entry; the next one works", () => {
    const { db, infantil, matchId } = device();
    const before = dumpOf(db);
    refuse(db, "memberships");
    expect(
      failureOf(() =>
        createPlayerInMatch(db, matchId, {
          teamId: infantil,
          name: "Ana",
          number: "4",
        }),
      ),
    ).toMatch(/disk full/);
    expect(dumpOf(db)).toEqual(before);
    db.run(sql`drop trigger refuse_memberships`);
    createPlayerInMatch(db, matchId, {
      teamId: infantil,
      name: "Ana",
      number: "4",
    });
    expectMirror(db, 2);
    expect(counts(db).call_up_entries).toBe(1);
  });

  // S19
  it("RF-140 RF-082: createPlayerInMatch for a team that does not exist throws and writes no player, membership or entry; a good call after it works", () => {
    const { db, infantil, matchId } = device();
    const before = dumpOf(db);
    expect(
      failureOf(() =>
        createPlayerInMatch(db, matchId, {
          teamId: infantil + 99,
          name: "Ghost",
          number: "1",
        }),
      ),
    ).toMatch(/FOREIGN KEY constraint failed/);
    expect(dumpOf(db)).toEqual(before);
    createPlayerInMatch(db, matchId, {
      teamId: infantil,
      name: "Ana",
      number: "4",
    });
    expectMirror(db, 2);
  });
});
