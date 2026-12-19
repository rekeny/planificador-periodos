import type { AppDatabase } from "@/data/database-types";
import { listPlayers } from "@/data/player-repository";
import { getTeam } from "@/data/team-repository";
import { isFormat } from "@/domain/format";
import { encodeTeamCode } from "@/domain/team-code";
import type { SharedTeam } from "@/domain/team-code";

/** RF-113: what the share screen shows for a team: its code, no code because it is too large, or nothing. */
export type TeamShareView =
  | { readonly kind: "code"; readonly name: string; readonly text: string }
  | { readonly kind: "tooLarge"; readonly name: string }
  | { readonly kind: "notFound" };

const NOT_FOUND: TeamShareView = { kind: "notFound" };

/**
 * Reads the team and all its players, deactivated ones included, in database order, at this
 * moment (E-072), and gives the text of its code. Writes nothing; a failing read is `notFound`.
 */
export function readTeamShare(db: AppDatabase, teamId: number): TeamShareView {
  try {
    const record = getTeam(db, teamId);
    if (record === undefined || !isFormat(record.defaultFormat)) {
      return NOT_FOUND;
    }
    const team: SharedTeam = {
      name: record.name,
      category: record.category === "" ? null : record.category,
      defaultFormat: record.defaultFormat,
      players: listPlayers(db, teamId).map(({ name, number, isActive }) => ({
        name,
        number,
        isActive,
      })),
    };
    const encoding = encodeTeamCode(team);
    return encoding.kind === "code"
      ? { kind: "code", name: team.name, text: encoding.text }
      : { kind: "tooLarge", name: team.name };
  } catch {
    return NOT_FOUND;
  }
}
