import { getDatabase } from "@/data/database";
import { createMatchDetailsDraft } from "@/state/match-details-draft";
import { createMatchesStore } from "@/state/matches-store";
import { createMatchSessionStore } from "@/state/match-session-store";
import { createNewMatchDraft } from "@/state/new-match-draft";
import { createSquadStore } from "@/state/squad-store";
import { createTeamImport } from "@/state/team-import-store";
import type { TeamImportStore } from "@/state/team-import-store";

let squadStore: ReturnType<typeof createSquadStore> | undefined;

/**
 * The one squad store of the app. It is built the first time it is asked for, never at import
 * time: modules load before the database is open and `getDatabase()` throws until then.
 */
export function getSquadStore(): ReturnType<typeof createSquadStore> {
  squadStore ??= createSquadStore(getDatabase());
  return squadStore;
}

let newMatchDraft: ReturnType<typeof createNewMatchDraft> | undefined;

/** The one new-match draft of the app, built on first use for the same reason as the squad store. */
export function getNewMatchDraft(): ReturnType<typeof createNewMatchDraft> {
  newMatchDraft ??= createNewMatchDraft(getDatabase(), () => new Date());
  return newMatchDraft;
}

let matchSessionStore: ReturnType<typeof createMatchSessionStore> | undefined;

/** The one match session store of the app, built on first use like the other stores. */
export function getMatchSessionStore(): ReturnType<
  typeof createMatchSessionStore
> {
  matchSessionStore ??= createMatchSessionStore(getDatabase());
  return matchSessionStore;
}

let matchesStore: ReturnType<typeof createMatchesStore> | undefined;

/** The one matches store of the app (lists of matches), built on first use like the other stores. */
export function getMatchesStore(): ReturnType<typeof createMatchesStore> {
  matchesStore ??= createMatchesStore(getDatabase());
  return matchesStore;
}

/**
 * A new match details draft on every call, never a shared one: each details screen owns its own
 * (D3 rule 4). Like the stores above, it needs the open database, so it is built when asked for.
 */
export function newMatchDetailsDraft(
  matchId: number,
): ReturnType<typeof createMatchDetailsDraft> {
  return createMatchDetailsDraft(getDatabase(), matchId);
}

/**
 * A new import session on every call: each reader screen owns its own, so nothing read is
 * remembered once the screen is left (RF-120, RF-130).
 */
export function newTeamImport(): TeamImportStore {
  return createTeamImport(getDatabase(), getSquadStore());
}
