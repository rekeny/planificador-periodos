import { and, eq } from "drizzle-orm";

import type { AppDatabase } from "./database-types";
import type { PlayerRecord } from "./records";
import { memberships, players } from "./schema";

/** What a new player stores; the number is text so "0" and "00" stay different (RF-016). */
export interface NewPlayerValues {
  readonly teamId: number;
  readonly name: string;
  readonly number: string;
}

/**
 * Saves a player as given (a repeated number or name is allowed, RF-017); starts active. The
 * player and their membership in the team are written in one transaction (RF-131, RF-140).
 */
export function createPlayer(
  db: AppDatabase,
  values: NewPlayerValues,
): PlayerRecord {
  return db.transaction((tx) => {
    const player = tx
      .insert(players)
      .values({ name: values.name, number: values.number })
      .returning({ id: players.id })
      .get();
    tx.insert(memberships)
      .values({ teamId: values.teamId, playerId: player.id, isActive: true })
      .run();
    return {
      id: player.id,
      teamId: values.teamId,
      name: values.name,
      number: values.number,
      isActive: true,
    };
  });
}

/** The columns a team sees of a player: the player's own and the team's state of them. */
const teamPlayerColumns = {
  id: players.id,
  teamId: memberships.teamId,
  name: players.name,
  number: players.number,
  isActive: memberships.isActive,
};

type Reader = Pick<AppDatabase, "select">;

function readTeamPlayer(
  reader: Reader,
  teamId: number,
  playerId: number,
): PlayerRecord | undefined {
  return reader
    .select(teamPlayerColumns)
    .from(memberships)
    .innerJoin(players, eq(players.id, memberships.playerId))
    .where(
      and(eq(memberships.teamId, teamId), eq(memberships.playerId, playerId)),
    )
    .get();
}

/**
 * The players of one team in database order, with their state in that team (RF-131, RF-133);
 * sorting is the state layer's (review P-01).
 */
export function listPlayers(db: AppDatabase, teamId: number): PlayerRecord[] {
  return db
    .select(teamPlayerColumns)
    .from(memberships)
    .innerJoin(players, eq(players.id, memberships.playerId))
    .where(eq(memberships.teamId, teamId))
    .orderBy(players.id)
    .all();
}

/** What editing a player changes; the state layer passes it already validated (RF-018). */
export interface PlayerEditValues {
  readonly name: string;
  readonly number: string;
}

/**
 * Replaces the name and number of one player, seen from every team they are in (RF-132), and
 * nothing else. Call-up snapshots keep what they stored (RF-019). A player who is not in the
 * team, or an unknown one, changes nothing and returns `undefined`.
 */
export function updatePlayer(
  db: AppDatabase,
  teamId: number,
  playerId: number,
  values: PlayerEditValues,
): PlayerRecord | undefined {
  return db.transaction((tx) => {
    if (readTeamPlayer(tx, teamId, playerId) === undefined) return undefined;
    tx.update(players)
      .set({ name: values.name, number: values.number })
      .where(eq(players.id, playerId))
      .run();
    return readTeamPlayer(tx, teamId, playerId);
  });
}

/**
 * Deactivates or reactivates a player in one team; the row stays, so old matches keep it
 * (RF-021, RF-022, RF-133). A player who is not in the team changes nothing and returns
 * `undefined`.
 */
export function setPlayerActive(
  db: AppDatabase,
  teamId: number,
  playerId: number,
  isActive: boolean,
): PlayerRecord | undefined {
  return db.transaction((tx) => {
    if (readTeamPlayer(tx, teamId, playerId) === undefined) return undefined;
    tx.update(memberships)
      .set({ isActive })
      .where(
        and(eq(memberships.teamId, teamId), eq(memberships.playerId, playerId)),
      )
      .run();
    return readTeamPlayer(tx, teamId, playerId);
  });
}
