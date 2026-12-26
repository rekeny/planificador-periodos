// Helpers of the tests of T007 on the player repository. This file holds no test calls. T008 gives
// `updatePlayer` and `setPlayerActive` the team's ID: only `edit` and `activeTo` change then.
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/data/database-types";
import { setPlayerActive, updatePlayer } from "@/data/player-repository";
import { createTeam } from "@/data/team-repository";
import { createTestDatabase } from "../support/test-database";

export const edit = (
  db: AppDatabase,
  id: number,
  name: string,
  number: string,
) => updatePlayer(db, id, { name, number });

export const activeTo = (db: AppDatabase, id: number, isActive: boolean) =>
  setPlayerActive(db, id, isActive);

function team(db: AppDatabase, name: string): number {
  return createTeam(db, { name, category: null, defaultFormat: 6 }).id;
}

/** A new migrated database with «Alevín A» and «Infantil B», both empty. */
export function twoTeams() {
  const db = createTestDatabase();
  return { db, alevin: team(db, "Alevín A"), infantil: team(db, "Infantil B") };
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
