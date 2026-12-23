// T018 of spec 003 (RF-126, E-090, E-099, D115, D116): an import that the device cannot save, or
// whose read of the list of teams fails, goes back to the list of teams with nothing created, and
// the reader does not read again by itself. The message on the list arrives in T019, so these tests
// do not look for it. The route does not exist yet: red.
import { screen } from "expo-router/testing-library";

import type { AppDatabase } from "@/data/database-types";
import * as importRepository from "@/data/team-import-repository";
import * as teamRepository from "@/data/team-repository";
import { camera } from "../support/camera-double";
import { allowWrites, failWrites } from "../support/squad-fixtures";
import { CADETE_B, codeFor, ELEVEN } from "../support/team-import-fixtures";
import {
  expectBackOnList,
  expectSummary,
  isReading,
  newDevice,
  openImport,
  playersMessage,
  pressImport,
  pushImport,
  teamIdOf,
  teamNames,
} from "../support/team-import-screen";
import { dumpOf, saveSharedTeam } from "../support/team-share-fixtures";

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
  saveSharedTeam(db, CADETE_B);
});
afterEach(() => {
  jest.restoreAllMocks();
});

/** Each way the save can fail; the returned function lets the device recover. */
const SAVE_FAILURES: [string, (database: AppDatabase) => () => void][] = [
  [
    "the data layer throws",
    () => {
      const spy = jest
        .spyOn(importRepository, "createTeamWithPlayers")
        .mockImplementation(() => {
          throw new Error("disk full");
        });
      return () => spy.mockRestore();
    },
  ],
  [
    "the players cannot be written, after the team was",
    (database) => {
      failWrites(database, "players", "INSERT");
      return () => allowWrites(database, "players", "INSERT");
    },
  ],
];

describe("import screen, the save fails", () => {
  it.each(SAVE_FAILURES)(
    "RF-126 E-090: when %s, the question closes, the coach is on the list and nothing was created; the reader does not read again",
    async (_what, breakSave) => {
      await openImport();
      const before = dumpOf(db);
      await camera.show(codeFor(ELEVEN));
      breakSave(db);
      await pressImport();
      expectBackOnList();
      expect(dumpOf(db)).toEqual(before);
      // The same code, still in front of the camera: there is no reader left to take it.
      await expect(camera.show(codeFor(ELEVEN))).rejects.toThrow(
        "No camera view is mounted",
      );
      expect(dumpOf(db)).toEqual(before);
      expect(screen.getByText("Cadete B")).toBeOnTheScreen();
      expect(screen.queryByText("Alevín A")).toBeNull();
    },
  );

  it.each(SAVE_FAILURES)(
    "RF-126 E-090: after %s, «Importar equipo» opened again reads afresh and can import",
    async (_what, breakSave) => {
      await openImport();
      await camera.show(codeFor(ELEVEN));
      const recover = breakSave(db);
      await pressImport();
      expectBackOnList();
      recover();
      await pushImport();
      expect(camera.views()).toBe(1);
      expect(isReading()).toBe(true);
      await camera.show(codeFor(ELEVEN));
      expectSummary("Alevín A", playersMessage(11));
      await pressImport();
      expect(screen).toHavePathname(`/teams/${teamIdOf(db, "Alevín A")}`);
    },
  );
});

describe("import screen, the list of teams cannot be read", () => {
  it("RF-126 E-099: no question is shown, the coach is on the list, nothing was created and the reader does not read again", async () => {
    await openImport();
    const before = dumpOf(db);
    const read = jest
      .spyOn(teamRepository, "listTeams")
      .mockImplementationOnce(() => {
        throw new Error("cannot read");
      });
    await camera.show(codeFor(ELEVEN));
    expect(read).toHaveBeenCalled();
    expectBackOnList();
    await expect(camera.show(codeFor(ELEVEN))).rejects.toThrow(
      "No camera view is mounted",
    );
    expect(dumpOf(db)).toEqual(before);
    expect(teamNames(db)).toEqual(["Cadete B"]);
  });
});
