// Helpers of the tests of T009b: deleting a team when some of its players are also in another team
// (RF-141, RF-142). This file holds no test calls. Shared players are made with a raw insert into
// `memberships` (`shareWith`), as `addMemberships` does not exist before D2.
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/data/database-types";
import { createTestDatabase } from "../support/test-database";
import { shareWith } from "./membership-fixtures";
import {
  addEntry,
  addMark,
  addMatch,
  addPlayer,
  addTeam,
} from "./schema-fixtures";

/** Every row of the six tables, in the order they were written: «as it was» is one `toEqual`. */
export function dump(db: AppDatabase) {
  const read = (table: string) =>
    db.all<unknown>(sql.raw(`select * from ${table} order by rowid`));
  return {
    teams: read("teams"),
    players: read("players"),
    memberships: read("memberships"),
    matches: read("matches"),
    call_up_entries: read("call_up_entries"),
    marks: read("marks"),
  };
}

/** The name and number of every player row, by ID, for the tests that ask who is left. */
export function playerNames(db: AppDatabase): string[] {
  return db
    .all<{ name: string }>(sql`select name from players order by id`)
    .map((row) => row.name);
}

/** The IDs of the teams that the player is in, ascending. */
export function teamsOfPlayer(db: AppDatabase, playerId: number): number[] {
  return db
    .all<{
      team_id: number;
    }>(
      sql`select team_id from memberships where player_id = ${playerId} order by team_id`,
    )
    .map((row) => row.team_id);
}

/**
 * «Alevín A» and «Infantil B». Juan is in both (active in both). Luis and Ana are in «Alevín A»
 * only and Bea too, deactivated; Pepe is in «Infantil B» only. «Alevín A» has two matches (Juan,
 * Luis, Ana and Bea are called up in the first, Luis and Ana in the second) and «Infantil B» one
 * (Juan and Pepe), each entry with a mark and Juan's entry there with two.
 */
export function sharedWorld() {
  const db = createTestDatabase();
  const alevin = addTeam(db, { name: "Alevín A" });
  const infantil = addTeam(db, { name: "Infantil B" });
  const juan = addPlayer(db, alevin, { name: "Juan", number: "7" });
  shareWith(db, infantil, juan);
  const luis = addPlayer(db, alevin, { name: "Luis", number: "8" });
  const ana = addPlayer(db, alevin, { name: "Ana", number: "9" });
  const bea = addPlayer(db, alevin, {
    name: "Bea",
    number: "10",
    isActive: false,
  });
  const pepe = addPlayer(db, infantil, { name: "Pepe", number: "11" });
  const m1 = addMatch(db, alevin, { date: "2026-12-01" });
  const m2 = addMatch(db, alevin, { date: "2026-12-02" });
  const mb = addMatch(db, infantil, { date: "2026-12-03" });
  const called = (match: number, who: [number, string, string][]) =>
    who.map(([id, playerName, playerNumber]) => {
      const entry = addEntry(db, match, id, { playerName, playerNumber });
      addMark(db, entry, { columnNumber: 1 });
      return entry;
    });
  called(m1, [
    [juan, "Juan", "7"],
    [luis, "Luis", "8"],
    [ana, "Ana", "9"],
    [bea, "Bea", "10"],
  ]);
  called(m2, [
    [luis, "Luis", "8"],
    [ana, "Ana", "9"],
  ]);
  const [juanInInfantil] = called(mb, [
    [juan, "Juan", "7"],
    [pepe, "Pepe", "11"],
  ]);
  addMark(db, juanInInfantil as number, { columnNumber: 2, mark: "sub" });
  return { db, alevin, infantil, juan, luis, ana, bea, pepe, m1, m2, mb };
}
