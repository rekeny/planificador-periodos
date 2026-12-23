// T019 of spec 003 (RF-126, E-090, E-099): several imports in a row seen from the list of teams, and
// a failed import on a device with no team.
import { screen, testRouter } from "expo-router/testing-library";

import type { AppDatabase } from "@/data/database-types";
import { listTeams } from "@/data/team-repository";
import { camera } from "../support/camera-double";
import { codeFor, ELEVEN } from "../support/team-import-fixtures";
import {
  expectSummary,
  isReading,
  newDevice,
  openList,
  playersMessage,
  pressImport,
  pushImport,
  teamIdOf,
} from "../support/team-import-screen";
import {
  button,
  expectMessage,
  expectNoMessage,
  failImport,
  FAILURES,
  IMPORT_TEAM,
  NEW_TEAM,
  NO_TEAMS,
  press,
} from "../support/team-list-import";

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

describe("list of teams with no team, an import that fails", () => {
  it.each(FAILURES)(
    "RF-126: after a failed %s, the message and the empty list show together, and still no team",
    async (failure, text) => {
      await openList();
      await pushImport();
      await failImport(db, failure);
      expectMessage(text);
      expect(screen.getByText(NO_TEAMS)).toBeOnTheScreen();
      expect(button(NEW_TEAM)).toBeOnTheScreen();
      expect(button(IMPORT_TEAM)).toBeOnTheScreen();
      expect(listTeams(db)).toEqual([]);
    },
  );
});

describe("list of teams, one import after another", () => {
  it.each([
    [FAILURES[0], FAILURES[1]],
    [FAILURES[1], FAILURES[0]],
  ] as [(typeof FAILURES)[number], (typeof FAILURES)[number]][])(
    "RF-126 E-090 E-099: after %s and then another failure, only the latest text shows, in one message",
    async ([first, firstText], [second, secondText]) => {
      await openList();
      await pushImport();
      await failImport(db, first);
      expectMessage(firstText);
      await press(IMPORT_TEAM);
      await failImport(db, second);
      expectMessage(secondText);
      expect(screen.queryByText(firstText)).toBeNull();
    },
  );

  it.each(FAILURES)(
    "RF-126: after a failed %s, «Importar equipo» opens a fresh reader, and after a good import the list shows no message",
    async (failure, text) => {
      await openList();
      await pushImport();
      await failImport(db, failure);
      expectMessage(text);
      await press(IMPORT_TEAM);
      expect(camera.views()).toBe(1);
      expect(isReading()).toBe(true);
      await camera.show(codeFor(ELEVEN));
      expectSummary("Alevín A", playersMessage(11));
      await pressImport();
      expect(screen).toHavePathname(`/teams/${teamIdOf(db, "Alevín A")}`);
      await testRouter.back();
      expect(screen).toHavePathname("/");
      expect(screen.getByText("Alevín A")).toBeOnTheScreen();
      expectNoMessage();
    },
  );
});
