import type { Format } from "@/domain/format";
import type { SharedPlayer } from "@/domain/team-code";

import type { AppDatabase } from "./database-types";
import type { TeamRecord } from "./records";
import { memberships, players } from "./schema";
import { createTeam } from "./team-repository";

/** RF-124, RF-126: what an imported team stores; the state layer passes it already decided. */
export interface ImportedTeamValues {
  readonly name: string;
  readonly category: string | null;
  readonly defaultFormat: Format;
  readonly players: readonly SharedPlayer[];
}

/** Saves the team and all its players in one transaction and returns the team row; all or nothing. */
export function createTeamWithPlayers(
  db: AppDatabase,
  values: ImportedTeamValues,
): TeamRecord {
  return db.transaction((tx) => {
    const team = createTeam(tx, {
      name: values.name,
      category: values.category,
      defaultFormat: values.defaultFormat,
    });
    // One player at a time, so the IDs and the memberships follow the code's order (RF-147).
    for (const { name, number, isActive } of values.players) {
      const player = tx
        .insert(players)
        .values({ teamId: team.id, name, number, isActive })
        .returning({ id: players.id })
        .get();
      tx.insert(memberships)
        .values({ teamId: team.id, playerId: player.id, isActive })
        .run();
    }
    return team;
  });
}
