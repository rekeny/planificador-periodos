import { and, count, eq, inArray, notExists } from "drizzle-orm";

import type { AppDatabase } from "./database-types";
import type { TeamRecord } from "./records";
import { matches, memberships, players, teams } from "./schema";

/** What a team stores; the state layer passes it already validated and normalised (T030). */
export interface TeamValues {
  readonly name: string;
  readonly category: string | null;
  readonly defaultFormat: number;
}

/** Saves a team as given (duplicates are allowed, RF-014) and returns the stored row. */
export function createTeam(db: AppDatabase, values: TeamValues): TeamRecord {
  return db.insert(teams).values(values).returning().get();
}

/**
 * Replaces a team's name, category and default format. An unknown ID changes nothing and returns
 * `undefined`; a default format outside 4, 6 and 8 throws from the check constraint (RF-085).
 */
export function updateTeam(
  db: AppDatabase,
  id: number,
  values: TeamValues,
): TeamRecord | undefined {
  return db.update(teams).set(values).where(eq(teams.id, id)).returning().get();
}

/** Every team in database order; sorting is the state layer's (review P-01). */
export function listTeams(db: AppDatabase): TeamRecord[] {
  return db.select().from(teams).orderBy(teams.id).all();
}

export function getTeam(db: AppDatabase, id: number): TeamRecord | undefined {
  return db.select().from(teams).where(eq(teams.id, id)).get();
}

/** What deleting a team would remove besides the team itself (RF-015). */
export interface TeamContents {
  readonly players: number;
  readonly matches: number;
}

/** Counts the team's memberships (inactive ones too) and the matches of a team; read only. */
export function countTeamContents(
  db: AppDatabase,
  teamId: number,
): TeamContents {
  const playerCount = db
    .select({ value: count() })
    .from(memberships)
    .innerJoin(players, eq(players.id, memberships.playerId))
    .where(eq(memberships.teamId, teamId))
    .get();
  const matchCount = db
    .select({ value: count() })
    .from(matches)
    .where(eq(matches.teamId, teamId))
    .get();
  return { players: playerCount?.value ?? 0, matches: matchCount?.value ?? 0 };
}

/**
 * Deletes a team and, in one transaction, the players who were in no other team (RF-142). The
 * team's cascades remove its matches, memberships, call-up entries and marks; a player who is
 * still in another team stays, with their memberships there. An unknown ID does nothing.
 */
export function deleteTeam(db: AppDatabase, teamId: number): void {
  db.transaction((tx) => {
    const playerIds = tx
      .select({ id: memberships.playerId })
      .from(memberships)
      .where(eq(memberships.teamId, teamId))
      .all()
      .map((row) => row.id);
    tx.delete(teams).where(eq(teams.id, teamId)).run();
    if (playerIds.length === 0) return;
    tx.delete(players)
      .where(
        and(
          inArray(players.id, playerIds),
          notExists(
            tx
              .select({ one: memberships.playerId })
              .from(memberships)
              .where(eq(memberships.playerId, players.id)),
          ),
        ),
      )
      .run();
  });
}
