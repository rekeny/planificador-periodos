// Helpers of the import session tests (T013). This file holds no test calls. Nothing is mocked: the
// session runs on the real squad store, the real domain and the real in-memory database. The only
// double is a spy that lets `listTeams` through, to count the reads of the list of teams.
import { listPlayers } from "@/data/player-repository";
import * as teamRepository from "@/data/team-repository";
import { encodeTeamCode } from "@/domain/team-code";
import type { SharedTeam } from "@/domain/team-code";
import { createSquadStore } from "@/state/squad-store";
import { createTeamImport } from "@/state/team-import-store";
import type { ImportStep, TeamImportStore } from "@/state/team-import-store";
import { codeOf, player, textOf } from "./team-code-fixtures";
import { saveSharedTeam } from "./team-share-fixtures";
import { createTestDatabase } from "./test-database";

/** «Alevín A» of E-089: ten active players and Luis, deactivated. */
export const ELEVEN: SharedTeam = {
  name: "Alevín A",
  category: "2014",
  defaultFormat: 6,
  players: [
    player("Mateo", "9"),
    player("Hugo", "4"),
    player("Pablo", "12"),
    player("Álex", "7"),
    player("Luis", "00", false),
    player("Iván", "15"),
    player("Sergio", "3"),
    player("Dani", "21"),
    player("Marc", "10"),
    player("Nico", "0"),
    player("Rubén", "8"),
  ],
};

export const CADETE_B: SharedTeam = {
  name: "Cadete B",
  category: null,
  defaultFormat: 8,
  players: [player("Juan", "7"), player("Ana", "8")],
};

/** The text of the QR code another device shows for this team. */
export function codeFor(team: SharedTeam): string {
  return textOf(encodeTeamCode(team));
}

/**
 * The same text put together by hand, for teams that `encodeTeamCode` refuses as too large but
 * that the reader accepts.
 */
export function handCode(team: SharedTeam): string {
  return codeOf(
    JSON.stringify([
      team.name,
      team.category ?? "",
      team.defaultFormat,
      team.players.map((p) => [p.name, p.number, p.isActive ? 1 : 0]),
    ]),
  );
}

export const WEB_ADDRESS = "https://www.fbm.es/competiciones";
export const VERSION_2 = "PLANPER:2:00000000:[]";
/** A code of «Alevín A» with one letter misread, so its check value no longer matches. */
export const DAMAGED = codeFor(ELEVEN).replace("Mateo", "Matea");
/** E-085: a well-formed code with a player numbered «07». */
export const NUMBER_07 = codeOf('["Alevín A","",6,[["Juan","07",1]]]');

export interface Device {
  readonly db: ReturnType<typeof createTestDatabase>;
  readonly squad: ReturnType<typeof createSquadStore>;
  /** The session of the reader screen that is open. */
  readonly store: TeamImportStore;
  /** The session of a reader screen opened again, on the same device. */
  reader(): TeamImportStore;
}

/**
 * A device with these teams (with no players) and a reader just opened. The squad store has not
 * loaded its list, so the name check cannot rest on what is in memory.
 */
export function deviceWith(...names: string[]): Device {
  const db = createTestDatabase();
  for (const name of names) {
    saveSharedTeam(db, { ...CADETE_B, name, players: [] });
  }
  const squad = createSquadStore(db);
  const reader = () => createTeamImport(db, squad);
  return { db, squad, store: reader(), reader };
}

export function stepOf(store: TeamImportStore): ImportStep {
  return store.getState().step;
}

export function savedIdOf(store: TeamImportStore): number {
  const step = stepOf(store);
  if (step.kind !== "saved") throw new Error(`not saved: ${step.kind}`);
  return step.teamId;
}

/** Every team of the device with its players, as the rows of a code, in database order. */
export function teamsOnDevice(db: Device["db"]) {
  return teamRepository.listTeams(db).map(({ id, ...team }) => ({
    ...team,
    players: listPlayers(db, id).map((p) =>
      player(p.name, p.number, p.isActive),
    ),
  }));
}

/** Counts the reads of the list of teams from now on; the real read still runs. */
export function spyOnListReads(): jest.SpyInstance {
  return jest.spyOn(teamRepository, "listTeams");
}
