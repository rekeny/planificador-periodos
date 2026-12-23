// T018 of spec 003 (RF-118; rule 3 of tasks.md): one import session per visit, and no store update
// while rendering. It is alone in its file on purpose: React prints «Cannot update a component while
// rendering» only once per component in a test file, so an earlier test that rendered the screen
// would use the warning up before the console is watched. The route does not exist yet: red.
import { testRouter } from "expo-router/testing-library";

import { camera } from "../support/camera-double";
import { createdTeamImports } from "../support/mock-app-stores";
import { spyOnConsole } from "../support/team-code-reader-screen";
import { codeFor, ELEVEN, WEB_ADDRESS } from "../support/team-import-fixtures";
import {
  expectBackOnList,
  newDevice,
  openImport,
  pressImport,
  pushImport,
} from "../support/team-import-screen";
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

beforeEach(() => {
  newDevice();
});
afterEach(async () => {
  jest.restoreAllMocks();
  await restoreWindow();
});

describe("import screen, one session per visit", () => {
  it("RF-118: re-renders keep the same session and a new visit has a new one, with no warning, no log and no update while rendering", async () => {
    const logged = spyOnConsole();
    await openImport();
    expect(createdTeamImports()).toHaveLength(1);
    await setWindow(667, 375);
    await camera.appState("active");
    await camera.show(WEB_ADDRESS);
    await setWindow(375, 667);
    await camera.show(codeFor(ELEVEN));
    expect(createdTeamImports()).toHaveLength(1);
    await pressImport();
    expect(createdTeamImports()).toHaveLength(1);
    await testRouter.back();
    await pushImport();
    await setWindow(667, 375);
    expect(createdTeamImports()).toHaveLength(2);
    await testRouter.back();
    expectBackOnList();
    expect(logged()).toEqual([]);
  });
});
