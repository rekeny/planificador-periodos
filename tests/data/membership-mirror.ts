// Helpers of the tests of T007 (RF-131, RF-133, RF-140, RF-147): while `players.team_id` and
// `players.is_active` still exist, every write of a player also writes their membership, and the
// two tables tell the same story. This file holds no test calls. It reads with raw SQL, so it never
// names the columns of `players` as types; T009 drops those columns and changes it.
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/data/database-types";

/** A (team, player, state) triple as the raw 0/1 of the database holds it. */
export interface Triple {
  readonly team_id: number;
  readonly player_id: number;
  readonly is_active: number;
}

/** What `players` says: one triple per player row, by player ID. */
export function playerTriples(db: AppDatabase): Triple[] {
  return db.all<Triple>(
    sql`select team_id, id as player_id, is_active from players order by id`,
  );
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

/**
 * The memberships mirror `players.team_id` and `players.is_active` exactly. `count` is how many
 * players the test expects, so that an empty database cannot pass it by being empty.
 */
export function expectMirror(db: AppDatabase, count: number): void {
  const players = playerTriples(db);
  expect(players).toHaveLength(count);
  expect(membershipTriples(db)).toEqual(players);
}
