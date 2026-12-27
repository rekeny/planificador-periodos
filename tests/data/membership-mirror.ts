// Helpers of the tests of T007 (RF-131, RF-133, RF-140, RF-147), kept true by T009: every write of a
// player also writes their membership. Since T009 `players` holds no team and no state, so the
// memberships are the only place they live and there is nothing left to mirror; `expectMirror`
// keeps its name and its calls and now asks that every player row has one membership (the tests that
// use it never share a player) and that no membership names a missing player. This file holds no test
// calls. It reads with raw SQL.
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/data/database-types";

/** A (team, player, state) triple as the raw 0/1 of the database holds it. */
export interface Triple {
  readonly team_id: number;
  readonly player_id: number;
  readonly is_active: number;
}

/** What `memberships` says, by player ID and then team. */
export function membershipTriples(db: AppDatabase): Triple[] {
  return db.all<Triple>(
    sql`select team_id, player_id, is_active from memberships order by player_id, team_id`,
  );
}

/** The memberships in the order they were written (rowid), for the tests of the order of an import. */
export function membershipsInWriteOrder(db: AppDatabase): Triple[] {
  return db.all<Triple>(
    sql`select team_id, player_id, is_active from memberships order by rowid`,
  );
}

/** The ID of every player row, ascending. */
export function playerIds(db: AppDatabase): number[] {
  return db
    .all<{ id: number }>(sql`select id from players order by id`)
    .map((row) => row.id);
}

/**
 * The players and their memberships tell the same story: `count` player rows (so that an empty
 * database cannot pass it by being empty), each with exactly one membership and no other row of
 * `memberships` pointing anywhere else.
 */
export function expectMirror(db: AppDatabase, count: number): void {
  const ids = playerIds(db);
  expect(ids).toHaveLength(count);
  expect(membershipTriples(db).map((m) => m.player_id)).toEqual(ids);
}
