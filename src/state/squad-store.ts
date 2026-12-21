import { createStore } from "zustand/vanilla";
import type { StoreApi } from "zustand/vanilla";
import type { AppDatabase } from "@/data/database-types";
import { createPlayer, listPlayers } from "@/data/player-repository";
import type { TeamRecord } from "@/data/records";
import { createTeam, getTeam, updateTeam } from "@/data/team-repository";
import type { TeamValues } from "@/data/team-repository";
import type { Format } from "@/domain/format";
import type { Player, Team } from "@/domain/squad";
import type { SharedTeam } from "@/domain/team-code";
import {
  validatePlayerInput,
  validateTeamInput,
} from "@/domain/squad-validation";
import { compareTeams } from "@/domain/team-order";
import type { SaveResult } from "@/state/save-result";
import {
  playersView,
  setPlayerActive,
  toPlayer,
  updatePlayer,
  writableTeamId,
} from "@/state/squad-player-actions";
import type { SquadContext } from "@/state/squad-player-actions";
import { deleteTeam, teamContents } from "@/state/squad-team-deletion";
import {
  clearImportFailure,
  importTeam,
  markImportFailure,
} from "@/state/squad-team-import";
import type { ImportFailure, ImportResult } from "@/state/squad-team-import";
import { sortedTeams, toTeam } from "@/state/squad-team-list";
import { readTeamShare } from "@/state/team-share";
import type { TeamShareView } from "@/state/team-share";

export interface TeamInput {
  readonly name: string;
  readonly category: string | null;
  readonly defaultFormat: Format;
}

export interface PlayerInput {
  readonly name: string;
  readonly number: string;
}

export interface SquadState {
  readonly teams: readonly Team[];
  /** The open team, or null while none is open or it was not found. */
  readonly team: Team | null;
  readonly players: readonly Player[];
  readonly duplicateNumbers: readonly string[];
  readonly status: "closed" | "open" | "notFound";
  loadTeams(): void;
  openTeam(id: number): void;
  createTeam(input: TeamInput): SaveResult;
  updateTeam(id: number, input: TeamInput): SaveResult;
  addPlayer(input: PlayerInput): SaveResult;
  updatePlayer(playerId: number, input: PlayerInput): SaveResult;
  setPlayerActive(playerId: number, isActive: boolean): SaveResult;
  /** What deleting the team would remove, or null when it is not found. Never called to render. */
  teamContents(teamId: number): { players: number; matches: number } | null;
  deleteTeam(teamId: number): SaveResult;
  /** The code of the team as it is now (RF-113). Read only; never called to render. */
  shareTeam(teamId: number): TeamShareView;
  /** Saves a received team under `name` (RF-126). */
  importTeam(team: SharedTeam, name: string): ImportResult;
  /** The failed import that the list of teams reports, or null. Never saved. */
  readonly importFailure: ImportFailure | null;
  markImportFailure(failure: ImportFailure): void;
  clearImportFailure(): void;
}

const SAVED: SaveResult = { kind: "saved" };
const SAVE_FAILED: SaveResult = { kind: "saveFailed" };
const UNCHANGED: SaveResult = { kind: "unchanged" };

const NO_PLAYERS = playersView([]);

type Set = StoreApi<SquadState>["setState"];
type Get = StoreApi<SquadState>["getState"];
export type SquadStore = StoreApi<SquadState>;

function openTeam(context: SquadContext, id: number): void {
  const { db, set } = context;
  context.deletedOpenTeam.value = false;
  try {
    const record = getTeam(db, id);
    if (record === undefined) {
      set({ status: "notFound", team: null, ...NO_PLAYERS });
      return;
    }
    const players = listPlayers(db, id).map(toPlayer);
    set({ status: "open", team: toTeam(record), ...playersView(players) });
  } catch {
    set({ status: "notFound", team: null, ...NO_PLAYERS });
  }
}

// The format is not normalised by the domain: it is a choice among 4, 6 and 8 made in the form.
function saveTeam(
  { db, set, get }: { db: AppDatabase; set: Set; get: Get },
  input: TeamInput,
  write: (values: TeamValues) => TeamRecord | undefined,
): SaveResult {
  const checked = validateTeamInput(input);
  if (checked.kind === "invalid") {
    return checked;
  }
  let saved: TeamRecord | undefined;
  let before: readonly Team[];
  try {
    // The list is read first: once the write is committed no read is left that could fail (RF-085).
    before = sortedTeams(db);
    saved = write({ ...checked.value, defaultFormat: input.defaultFormat });
  } catch {
    return SAVE_FAILED;
  }
  if (saved === undefined) {
    return SAVE_FAILED;
  }
  // The saved team replaces its old copy (or joins the list) in memory, in the same sorted order.
  const team = toTeam(saved);
  const teams = [...before.filter((other) => other.id !== team.id), team];
  // The open team shows the new data at once (the team screen's header).
  const open = get().team;
  set({
    teams: teams.sort(compareTeams),
    ...(open !== null && open.id === team.id ? { team } : {}),
  });
  return SAVED;
}

function addPlayer(context: SquadContext, input: PlayerInput) {
  const { db, set, get } = context;
  const teamId = writableTeamId(context);
  if (teamId === null) {
    return UNCHANGED;
  }
  const checked = validatePlayerInput(input);
  if (checked.kind === "invalid") {
    return checked;
  }
  try {
    const record = createPlayer(db, { teamId, ...checked.value });
    set(playersView([...get().players, toPlayer(record)]));
    return SAVED;
  } catch {
    return SAVE_FAILED;
  }
}

export function createSquadStore(db: AppDatabase): SquadStore {
  return createStore<SquadState>()((set, get) => {
    const context: SquadContext = {
      db,
      set,
      get,
      deletedOpenTeam: { value: false },
    };
    return {
      teams: [],
      team: null,
      ...NO_PLAYERS,
      status: "closed",
      loadTeams() {
        try {
          set({ teams: sortedTeams(db) });
        } catch {
          set({ teams: [] });
        }
      },
      openTeam: (id) => openTeam(context, id),
      createTeam: (input) =>
        saveTeam({ db, set, get }, input, (values) => createTeam(db, values)),
      updateTeam: (id, input) =>
        saveTeam({ db, set, get }, input, (values) =>
          updateTeam(db, id, values),
        ),
      addPlayer: (input) => addPlayer(context, input),
      updatePlayer: (id, input) => updatePlayer(context, id, input),
      setPlayerActive: (id, isActive) => setPlayerActive(context, id, isActive),
      teamContents: (id) => teamContents(context, id),
      deleteTeam: (id) => deleteTeam(context, id),
      shareTeam: (id) => readTeamShare(db, id),
      importTeam: (team, name) => importTeam(context, team, name),
      importFailure: null,
      markImportFailure: (failure) => markImportFailure(context, failure),
      clearImportFailure: () => clearImportFailure(context),
    };
  });
}
