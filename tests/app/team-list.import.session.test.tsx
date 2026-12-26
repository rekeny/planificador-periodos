// T019 of spec 003 (RF-126, R2; rule 3 of tasks.md): the message of a failed import is cleared when
// the list of teams loses focus, never while it is drawn. It is alone in its file on purpose: React
// prints «Cannot update a component while rendering» only once per component in a test file, so an
// earlier test that rendered the screens would use the warning up before the console is watched.
import { act, screen, testRouter } from "expo-router/testing-library";

import { getSquadStore } from "@/state/app-stores";
import { ALL_MATCHES } from "../support/match-lists";
import { CADETE_B } from "../support/team-import-fixtures";
import { spyOnConsole } from "../support/team-code-reader-screen";
import { newDevice, openList, pushImport } from "../support/team-import-screen";
import {
  expectMessage,
  expectNoMessage,
  failImport,
  press,
  SAVE_FAILED,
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

afterEach(async () => {
  jest.restoreAllMocks();
  await restoreWindow();
});

describe("list of teams, when the message is cleared", () => {
  it("RF-126: clearImportFailure() runs when the list loses focus and never while it is drawn, and drawing it again keeps the message, with no log and no update while rendering", async () => {
    const db = newDevice();
    // A team from the start: an empty list getting its first one is another tree, not a redraw.
    saveSharedTeam(db, CADETE_B);
    const logged = spyOnConsole();
    const squad = getSquadStore();
    const cleared = jest.spyOn(squad.getState(), "clearImportFailure");
    const drawAgain = async (name: string): Promise<void> => {
      await act(async () =>
        squad.getState().createTeam({ name, category: null, defaultFormat: 6 }),
      );
      expect(screen.getByText(name)).toBeOnTheScreen();
    };

    await openList();
    await drawAgain("Alevín B");
    await setWindow(667, 375);
    expect(cleared).not.toHaveBeenCalled();

    await pushImport();
    expect(cleared).toHaveBeenCalled();
    await failImport(db, "save");
    expectMessage(SAVE_FAILED);
    const calls = cleared.mock.calls.length;
    await drawAgain("Benjamín");
    await setWindow(375, 667);
    expect(cleared).toHaveBeenCalledTimes(calls);
    expectMessage(SAVE_FAILED);

    await press(ALL_MATCHES);
    expect(cleared.mock.calls.length).toBeGreaterThan(calls);
    expect(squad.getState().importFailure).toBeNull();
    await testRouter.back();
    expectNoMessage();
    expect(logged()).toEqual([]);
  });
});
