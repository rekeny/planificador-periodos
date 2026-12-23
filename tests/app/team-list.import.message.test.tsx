// T019 of spec 003 (RF-126, D127, R2; rule 13 of tasks.md): how long the message of a failed import
// stays on the list of teams. No timer removes it and nothing removes it while the coach stays on
// the list; leaving the list does.
import {
  act,
  fireEvent,
  screen,
  testRouter,
} from "expo-router/testing-library";

import type { AppDatabase } from "@/data/database-types";
import { getSquadStore } from "@/state/app-stores";
import { camera } from "../support/camera-double";
import { ALL_MATCHES } from "../support/match-lists";
import { CADETE_B } from "../support/team-import-fixtures";
import { newDevice, openList, pushImport } from "../support/team-import-screen";
import {
  expectMessage,
  expectNoMessage,
  failImport,
  FAILURES,
  IMPORT_TEAM,
  NEW_TEAM,
  press,
} from "../support/team-list-import";
import { saveSharedTeam } from "../support/team-share-fixtures";
import { restoreWindow, setWindow } from "../support/window-size";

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

const TEN_MINUTES = 10 * 60 * 1000;

let db: AppDatabase;

beforeEach(() => {
  db = newDevice();
  saveSharedTeam(db, CADETE_B);
});
afterEach(async () => {
  jest.restoreAllMocks();
  await restoreWindow();
});

/** The ways the coach leaves the list of teams. */
const DEPARTURES: [string, () => Promise<unknown>][] = [
  [
    "opens a team",
    async () => fireEvent.press(screen.getByText(CADETE_B.name)),
  ],
  ["presses «Nuevo equipo»", async () => press(NEW_TEAM)],
  ["presses «Importar equipo»", async () => press(IMPORT_TEAM)],
  ["presses «Todos los partidos»", async () => press(ALL_MATCHES)],
];

async function listWithMessage(failure: "save" | "read"): Promise<void> {
  await openList();
  await pushImport();
  await failImport(db, failure);
}

describe("list of teams, the message of a failed import stays", () => {
  it.each(FAILURES)(
    "RF-126: after a failed %s, ten minutes later the message is still there",
    async (failure, text) => {
      await listWithMessage(failure);
      expectMessage(text);
      await act(async () => jest.advanceTimersByTime(TEN_MINUTES));
      expectMessage(text);
    },
  );

  it.each(FAILURES)(
    "RF-126: after a failed %s, the app in the background and back, the device turned and the list drawn again leave it there",
    async (failure, text) => {
      await listWithMessage(failure);
      for (const state of ["inactive", "background", "active"] as const) {
        await camera.appState(state);
        expectMessage(text);
      }
      await setWindow(667, 375);
      expectMessage(text);
      await setWindow(375, 667);
      expectMessage(text);
      await act(async () =>
        getSquadStore().getState().createTeam({
          name: "Benjamín",
          category: null,
          defaultFormat: 4,
        }),
      );
      expect(screen.getByText("Benjamín")).toBeOnTheScreen();
      expectMessage(text);
    },
  );
});

describe("list of teams, the message of a failed import goes", () => {
  it.each(
    FAILURES.flatMap(([failure, text]) =>
      DEPARTURES.map(([what, leave]) => [failure, what, text, leave] as const),
    ),
  )(
    "RF-126: after a failed %s, when the coach %s and comes back, the message is gone",
    async (failure, _what, text, leave) => {
      await listWithMessage(failure);
      expectMessage(text);
      await leave();
      expect(screen).not.toHavePathname("/");
      await testRouter.back();
      expect(screen).toHavePathname("/");
      expectNoMessage();
    },
  );
});
