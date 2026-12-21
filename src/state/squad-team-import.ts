import { createTeamWithPlayers } from "@/data/team-import-repository";
import type { TeamRecord } from "@/data/records";
import type { Team } from "@/domain/squad";
import type { SharedTeam } from "@/domain/team-code";
import { compareTeams } from "@/domain/team-order";
import type { SquadContext } from "@/state/squad-player-actions";
import { sortedTeams, toTeam } from "@/state/squad-team-list";

export type ImportResult =
  | { readonly kind: "saved"; readonly teamId: number }
  | { readonly kind: "saveFailed" };

/** R1: which failure the list of teams reports, `error.saveFailed` or `db.openFailed`. */
export type ImportFailure = "saveFailed" | "readFailed";

/**
 * Saves the received team under `name` and puts it in `teams` in its place by name (RF-126). A
 * failure changes nothing, and marking it for the list of teams is left to the caller.
 */
export function importTeam(
  context: SquadContext,
  team: SharedTeam,
  name: string,
): ImportResult {
  let before: readonly Team[];
  let saved: TeamRecord;
  try {
    // The list is read first: once the write is committed no read is left that could fail (RF-085).
    before = sortedTeams(context.db);
    saved = createTeamWithPlayers(context.db, { ...team, name });
  } catch {
    return { kind: "saveFailed" };
  }
  const teams = [...before, toTeam(saved)].sort(compareTeams);
  context.set({ teams });
  return { kind: "saved", teamId: saved.id };
}

export function markImportFailure(
  { set }: SquadContext,
  failure: ImportFailure,
): void {
  set({ importFailure: failure });
}

export function clearImportFailure({ set, get }: SquadContext): void {
  if (get().importFailure !== null) {
    set({ importFailure: null });
  }
}
