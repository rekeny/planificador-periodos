// Helpers of the tests of T007 and T008 on the player repository. This file holds no test calls.
// Since T008 `updatePlayer` and `setPlayerActive` take the team's ID, and so do `edit` and `activeTo`.
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/data/database-types";
import {
  listPlayers,
  setPlayerActive,
  updatePlayer,
} from "@/data/player-repository";
import { createTeam } from "@/data/team-repository";
import { createTestDatabase } from "../support/test-database";

export const edit = (
  db: AppDatabase,
  teamId: number,
  id: number,
  name: string,
  number: string,
) => updatePlayer(db, teamId, id, { name, number });

export const activeTo = (
  db: AppDatabase,
  teamId: number,
  id: number,
  isActive: boolean,
) => setPlayerActive(db, teamId, id, isActive);

/** What each team lists, as «name number state», in the order of `teams`. */
export function listsOf(db: AppDatabase, teams: readonly number[]): string[][] {
  return teams.map((team) =>
    listPlayers(db, team).map(
      (p) => `${p.name} ${p.number} ${p.isActive ? "on" : "off"}`,
    ),
  );
}

/** A new team with no players. */
export function newTeam(db: AppDatabase, name: string): number {
  return createTeam(db, { name, category: null, defaultFormat: 6 }).id;
}

/** A new migrated database with «Alevín A» and «Infantil B», both empty. */
export function twoTeams() {
  const db = createTestDatabase();
  return {
    db,
    alevin: newTeam(db, "Alevín A"),
    infantil: newTeam(db, "Infantil B"),
  };
}

/**
 * Puts a player who exists into another team, as `addMemberships` will in D2: a raw insert into
 * `memberships` (the repository function arrives in D2). The state is that of the new membership.
 */
export function shareWith(
  db: AppDatabase,
  teamId: number,
  playerId: number,
  isActive = true,
): void {
  db.run(
    sql`insert into memberships (team_id, player_id, is_active) values (${teamId}, ${playerId}, ${isActive ? 1 : 0})`,
  );
}

/** Sets the state of one membership only, and leaves `players.is_active` as it is. */
export function setMembershipActive(
  db: AppDatabase,
  teamId: number,
  playerId: number,
  isActive: boolean,
): void {
  db.run(
    sql`update memberships set is_active = ${isActive ? 1 : 0} where team_id = ${teamId} and player_id = ${playerId}`,
  );
}

/**
 * Makes the old columns lie: every player's `team_id` moves to the other of the two teams and
 * their `is_active` becomes the opposite of what it was. A read that still looks at them shows it
 * (T008, S10); memberships are not touched.
 */
export function poisonOldColumns(db: AppDatabase, a: number, b: number): void {
  db.run(
    sql`update players set team_id = case team_id when ${a} then ${b} else ${a} end, is_active = 1 - is_active`,
  );
}

/** Every write of that kind on the table fails from now on, as a full device would. */
export function refuse(
  db: AppDatabase,
  when: "insert" | "update",
  table: string,
): void {
  db.run(
    sql.raw(
      `create trigger refuse_${when}_${table} before ${when} on ${table} begin select raise(abort, 'disk full'); end`,
    ),
  );
}
