// T020 of spec 003 (RF-124, RF-127, RF-128, RF-130, E-076, E-082): the name question of the import
// screen: one single question, «Crear», «Cancelar», that it closes only with them and that it
// survives the app going to the background. Red first: the screen draws nothing for `nameInUse`.
import { act, screen, testRouter } from "expo-router/testing-library";

import { listTeamMatches } from "@/data/match-repository";
import { listPlayers } from "@/data/player-repository";
import { listTeams } from "@/data/team-repository";
import type { AppDatabase } from "@/data/database-types";
import { camera } from "../support/camera-double";
import { pressBack, tapOutside } from "../support/choice-dialog-harness";
import { addMatch } from "../support/match-lists";
import { CADETE_B, codeFor, ELEVEN } from "../support/team-import-fixtures";
import {
  expectBackOnList,
  expectNoSummary,
  expectSummary,
  isReading,
  newDevice,
  openImport,
  playersMessage,
  playerTexts,
  pressCancel,
  teamIdOf,
  teamNames,
  topScreenTexts,
} from "../support/team-import-screen";
import {
  expectNoQuestion,
  expectQuestion,
  expectRowsKept,
  pressCreate,
  textFields,
} from "../support/team-import-name-in-use";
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
/** The «Alevín A» already on the device: other category, format and players than the code's. */
let old: number;

beforeEach(() => {
  db = newDevice();
  old = saveSharedTeam(db, {
    ...CADETE_B,
    name: "Alevín A",
    category: "2015",
  });
  addMatch(db, old, { date: "2026-12-05" });
});
afterEach(() => {
  jest.restoreAllMocks();
});

/** «Alevín A» is read on a device that has it: the question is open. */
async function openNameQuestion(): Promise<void> {
  await openImport();
  await camera.show(codeFor(ELEVEN));
  expectQuestion("Alevín A", "Alevín A (2)");
}

describe("name question, the single question", () => {
  it("RF-127 E-076: reading «Alevín A» on a device that has it asks one question with the new name, over the reader, before anything is saved", async () => {
    await openImport();
    const before = dumpOf(db);
    expectNoQuestion();
    expectNoSummary();
    await camera.show(codeFor(ELEVEN));
    expectQuestion("Alevín A", "Alevín A (2)");
    expect(screen).toHavePathname("/teams/import");
    expect(camera.views()).toBe(1);
    expect(isReading()).toBe(false);
    expect(dumpOf(db)).toEqual(before);
  });
});

describe("name question, «Crear»", () => {
  it("RF-124 RF-127 E-076: it lands on «Alevín A (2)» with the data and players of the code; the old «Alevín A», its players and its match are unchanged", async () => {
    await openNameQuestion();
    const before = dumpOf(db);
    await pressCreate();

    const created = teamIdOf(db, "Alevín A (2)");
    expect(screen).toHavePathname(`/teams/${created}`);
    expect(headerTitles().at(-1)).toBe("Alevín A (2)");
    expectNoQuestion();
    expectNoSummary();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(camera.views()).toBe(0);
    expect(playerTexts().slice(0, 5)).toEqual([
      "0",
      "Nico",
      "00",
      "Luis",
      "Desactivado",
    ]);
    expect(topScreenTexts().slice(-2)).toEqual([
      "Partidos",
      "Todavía no hay partidos.",
    ]);
    expect(listTeams(db).find((team) => team.id === created)).toMatchObject({
      category: "2014",
      defaultFormat: 6,
    });
    expect(
      listPlayers(db, created)
        .map((p) => `${p.number} ${p.name} ${p.isActive}`)
        .sort(),
    ).toEqual(
      ELEVEN.players.map((p) => `${p.number} ${p.name} ${p.isActive}`).sort(),
    );
    expectRowsKept(before, dumpOf(db));
    expect(listPlayers(db, old)).toHaveLength(2);
    expect(listTeamMatches(db, old)).toHaveLength(1);
  });

  it("RF-124 RF-127 E-076: Back from «Alevín A (2)» goes to the list of teams, which has both", async () => {
    await openNameQuestion();
    await pressCreate();
    await testRouter.back();
    expectBackOnList();
    expect(teamNames(db)).toEqual(["Alevín A", "Alevín A (2)"]);
    expect(screen.getByText("Alevín A")).toBeOnTheScreen();
    expect(screen.getByText("Alevín A (2)")).toBeOnTheScreen();
  });
});

describe("name question, «Cancelar»", () => {
  it("RF-128 E-082: it goes back to the list of teams with nothing created or changed, and no other question or message", async () => {
    await openNameQuestion();
    const before = dumpOf(db);
    await pressCancel();
    expectBackOnList();
    expectNoQuestion();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(dumpOf(db)).toEqual(before);
    expect(teamNames(db)).toEqual(["Alevín A"]);
    expect(screen.getByText("Alevín A")).toBeOnTheScreen();
  });

  it("RF-128 E-082: the question has no field to type another name", async () => {
    await openNameQuestion();
    expect(textFields()).toBe(0);
  });
});

describe("name question, it closes only with its buttons", () => {
  it.each([
    ["a tap outside the card", tapOutside],
    ["the Android Back button (onRequestClose)", pressBack],
  ])(
    "RF-128: %s does nothing: the question stays and nothing is created",
    async (_what, close) => {
      await openNameQuestion();
      const before = dumpOf(db);
      await act(async () => close());
      expectQuestion("Alevín A", "Alevín A (2)");
      expect(screen).toHavePathname("/teams/import");
      expect(dumpOf(db)).toEqual(before);
    },
  );
});

describe("name question, the app in the background", () => {
  it("RF-130 RF-127: to the background and back with the question open: it is still open, nothing is saved and «Crear» still creates the team", async () => {
    await openNameQuestion();
    const before = dumpOf(db);
    for (const state of ["inactive", "background", "active"] as const) {
      await camera.appState(state);
    }
    expectQuestion("Alevín A", "Alevín A (2)");
    expect(isReading()).toBe(false);
    expect(dumpOf(db)).toEqual(before);
    await pressCreate();
    expect(screen).toHavePathname(`/teams/${teamIdOf(db, "Alevín A (2)")}`);
  });
});

describe("name question, only when the name is in use", () => {
  it("RF-127 E-076: a free name still asks the summary, not this question", async () => {
    await openImport();
    await camera.show(codeFor({ ...ELEVEN, name: "Infantil" }));
    expectSummary("Infantil", playersMessage(11));
    expectNoQuestion();
  });
});
