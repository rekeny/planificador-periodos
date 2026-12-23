// T018 of spec 003 (RF-118, RF-123–RF-126, E-067, E-070, E-073, E-074, E-089): the import screen,
// from the reader to the summary and to the new team or back to the list, through renderRouter with
// the real stores, the in-memory database and the camera double. The route
// `src/app/teams/import.tsx` does not exist yet: red.
import { screen, testRouter } from "expo-router/testing-library";

import { listTeamMatches } from "@/data/match-repository";
import { listPlayers } from "@/data/player-repository";
import { listTeams } from "@/data/team-repository";
import type { AppDatabase } from "@/data/database-types";
import { camera } from "../support/camera-double";
import { addMatch } from "../support/match-lists";
import { freshDraft, pressNewMatch } from "../support/new-match-form";
import { presentations } from "../support/screen-presentation";
import { headerConfigs } from "../support/screen-reading";
import { player } from "../support/team-code-fixtures";
import { HINT } from "../support/team-code-reader-screen";
import { CADETE_B, codeFor, ELEVEN } from "../support/team-import-fixtures";
import {
  DUPLICATE_7,
  expectBackOnList,
  expectSummary,
  isReading,
  newDevice,
  openImport,
  playersMessage,
  playerTexts,
  pressCancel,
  pressImport,
  teamIdOf,
  teamNames,
  topScreenTexts,
} from "../support/team-import-screen";
import { dumpOf, saveSharedTeam } from "../support/team-share-fixtures";
import { headerTitles } from "../support/team-screen";

jest.mock("expo-camera", () => jest.requireActual("../support/camera-double"));
jest.mock("expo-sqlite", () => {
  throw new Error("expo-sqlite was loaded in Jest");
});
jest.mock("@/data/database", () =>
  jest
    .requireActual<typeof import("../support/mock-database")>(
      "../support/mock-database",
    )
    .mockDatabaseModule(),
);
jest.mock("expo-splash-screen", () => ({
  preventAutoHideAsync: jest.fn(() => Promise.resolve(true)),
  hideAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock("@/state/database-ready", () => ({
  initializeDatabase: jest.fn(() => Promise.resolve()),
}));
jest.mock("@/state/app-stores", () =>
  jest
    .requireActual<typeof import("../support/mock-app-stores")>(
      "../support/mock-app-stores",
    )
    .mockAppStoresModule(),
);

let db: AppDatabase;

beforeEach(() => {
  db = newDevice();
});
afterEach(() => {
  jest.restoreAllMocks();
});

/** The code of the team read, «Importar» pressed; returns the ID of the team it created. */
async function importTeam(code: string, name: string): Promise<number> {
  await openImport();
  await camera.show(code);
  await pressImport();
  const teamId = teamIdOf(db, name);
  expect(screen).toHavePathname(`/teams/${teamId}`);
  return teamId;
}

describe("import screen, the reader", () => {
  it("RF-118: «Importar equipo» is a normal screen over the list, with the camera reading and its hint", async () => {
    await openImport();
    expect(presentations()).toEqual(["push", "push"]);
    expect(headerConfigs().at(-1)?.hidden ?? false).toBe(false);
    expect(camera.views()).toBe(1);
    expect(isReading()).toBe(true);
    expect(screen.getByText(HINT)).toBeOnTheScreen();
  });
});

describe("import screen, the summary", () => {
  it("RF-123 E-089: reading the code of «Alevín A», 11 players with the deactivated one, shows the summary, stops the camera and saves nothing", async () => {
    await openImport();
    const before = dumpOf(db);
    await camera.show(codeFor(ELEVEN));
    expectSummary("Alevín A", playersMessage(11));
    expect(camera.views()).toBe(1);
    expect(isReading()).toBe(false);
    expect(screen).toHavePathname("/teams/import");
    expect(dumpOf(db)).toEqual(before);
  });
});

describe("import screen, «Importar»", () => {
  it("RF-126 E-067: it lands on the new team's screen, with its 11 players sorted, Luis deactivated and no other message", async () => {
    const teamId = await importTeam(codeFor(ELEVEN), "Alevín A");
    expect(headerTitles().at(-1)).toBe("Alevín A");
    expect(topScreenTexts()).toEqual([
      "Nuevo partido",
      "Nuevo jugador",
      "Compartir equipo",
      "Jugadores",
      "0",
      "Nico",
      "00",
      "Luis",
      "Desactivado",
      "3",
      "Sergio",
      "4",
      "Hugo",
      "7",
      "Álex",
      "8",
      "Rubén",
      "9",
      "Mateo",
      "10",
      "Marc",
      "12",
      "Pablo",
      "15",
      "Iván",
      "21",
      "Dani",
      "Partidos",
      "Todavía no hay partidos.",
    ]);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(camera.views()).toBe(0);
    expect(presentations()).toEqual(["push", "push"]);
    expect(listPlayers(db, teamId)).toHaveLength(11);
  });

  it("RF-126 E-067: Back from the new team goes to the list of teams, never to the reader; the list has it with its category, and it kept 6 periods", async () => {
    await importTeam(codeFor(ELEVEN), "Alevín A");
    await testRouter.back();
    expectBackOnList();
    expect(screen.getByText("Alevín A")).toBeOnTheScreen();
    expect(screen.getByText("2014")).toBeOnTheScreen();
    expect(listTeams(db)).toMatchObject([
      { name: "Alevín A", category: "2014", defaultFormat: 6 },
    ]);
  });

  it("RF-124 E-070: the new team has no matches, while the team already on the device keeps its own", async () => {
    const cadete = saveSharedTeam(db, CADETE_B);
    addMatch(db, cadete, { date: "2026-12-05" });
    const teamId = await importTeam(codeFor(ELEVEN), "Alevín A");
    expect(listTeamMatches(db, teamId)).toEqual([]);
    expect(listTeamMatches(db, cadete)).toHaveLength(1);
    expect(topScreenTexts().slice(-2)).toEqual([
      "Partidos",
      "Todavía no hay partidos.",
    ]);
  });

  it("RF-124 E-073: a new match of the imported team calls up the 10 active players and not Luis", async () => {
    freshDraft(db);
    await importTeam(codeFor(ELEVEN), "Alevín A");
    await pressNewMatch();
    expect(screen.getAllByRole("checkbox")).toHaveLength(10);
    expect(screen.getAllByRole("checkbox", { checked: true })).toHaveLength(10);
    expect(screen.getByText("10 convocados")).toBeOnTheScreen();
    expect(screen.queryByText("Luis")).toBeNull();
  });

  it("RF-124 RF-125 E-073: two deactivated players, one with Juan's number, arrive deactivated, with no repeated-number warning and out of the call-up", async () => {
    freshDraft(db);
    await importTeam(
      codeFor({
        name: "Alevín A",
        category: "2014",
        defaultFormat: 6,
        players: [
          player("Juan", "7"),
          player("Ana", "7", false),
          player("Luis", "00", false),
        ],
      }),
      "Alevín A",
    );
    expect(playerTexts()).toEqual([
      "00",
      "Luis",
      "Desactivado",
      "7",
      "Ana",
      "Desactivado",
      "7",
      "Juan",
    ]);
    expect(screen.queryByText(DUPLICATE_7)).toBeNull();
    await pressNewMatch();
    expect(screen.getAllByRole("checkbox")).toHaveLength(1);
    expect(screen.getByRole("checkbox", { checked: true })).toHaveTextContent(
      /Juan/,
    );
  });

  it("RF-125 E-074: two active players numbered 7 are both imported and the team shows the repeated-number warning", async () => {
    const teamId = await importTeam(
      codeFor({
        name: "Alevín A",
        category: "2014",
        defaultFormat: 6,
        players: [player("Juan", "7"), player("Ana", "7")],
      }),
      "Alevín A",
    );
    expect(screen.getByText(DUPLICATE_7)).toBeOnTheScreen();
    expect(listPlayers(db, teamId)).toMatchObject([
      { number: "7" },
      { number: "7" },
    ]);
  });
});

describe("import screen, «Cancelar»", () => {
  it("RF-123 E-089: it goes back to the list of teams and creates no team and no player", async () => {
    saveSharedTeam(db, CADETE_B);
    await openImport();
    const before = dumpOf(db);
    await camera.show(codeFor(ELEVEN));
    await pressCancel();
    expectBackOnList();
    expect(dumpOf(db)).toEqual(before);
    expect(teamNames(db)).toEqual(["Cadete B"]);
    expect(screen.getByText("Cadete B")).toBeOnTheScreen();
    expect(screen.queryByText("Alevín A")).toBeNull();
  });
});
