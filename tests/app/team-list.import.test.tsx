// T019 of spec 003 (RF-118, RF-126, E-090, E-099): «Importar equipo» on the list of teams and the
// message of a failed import there, through renderRouter with the real stores, the in-memory
// database and the camera double.
import { screen, testRouter } from "expo-router/testing-library";

import type { AppDatabase } from "@/data/database-types";
import { camera } from "../support/camera-double";
import { expectBannerNotOverlay, isOverlay } from "../support/banner-placement";
import { ALL_MATCHES } from "../support/match-lists";
import { headerConfigs } from "../support/screen-reading";
import { CADETE_B, codeFor, ELEVEN } from "../support/team-import-fixtures";
import {
  isReading,
  newDevice,
  openList,
  pressImport,
  pushImport,
  teamIdOf,
  TITLE,
} from "../support/team-import-screen";
import {
  button,
  expectMessage,
  expectNoMessage,
  failImport,
  IMPORT_TEAM,
  NEW_TEAM,
  OPEN_FAILED,
  press,
  SAVE_FAILED,
} from "../support/team-list-import";
import { dumpOf, saveSharedTeam } from "../support/team-share-fixtures";
import {
  ancestorsOf,
  inTreeOrder,
  styleOf,
  wholeScreen,
} from "../support/team-share-screen";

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

describe("list of teams, «Importar equipo»", () => {
  it.each([
    ["with no team", false],
    ["with a team", true],
  ])(
    "RF-118: %s, it is next to «Nuevo equipo» in one row, «Todos los partidos» stays below, and it opens the import screen",
    async (_what, withTeam) => {
      if (withTeam) saveSharedTeam(db, CADETE_B);
      await openList();
      const create = button(NEW_TEAM);
      const importing = button(IMPORT_TEAM);
      const all = button(ALL_MATCHES);
      expect(create).toBeEnabled();
      expect(importing).toBeEnabled();
      const row = ancestorsOf(create).find((up) =>
        ancestorsOf(importing).includes(up),
      );
      if (row === undefined) throw new Error("The buttons share no view");
      expect(styleOf(row).flexDirection).toBe("row");
      expect(ancestorsOf(all)).not.toContain(row);
      const order = [create, importing, all];
      if (withTeam) order.unshift(screen.getByText("Cadete B"));
      expect(inTreeOrder(order, wholeScreen())).toEqual(order.map((_, i) => i));
      await press(IMPORT_TEAM);
      expect(screen).toHavePathname("/teams/import");
      expect(headerConfigs().at(-1)?.title).toBe(TITLE);
      expect(camera.views()).toBe(1);
      expect(isReading()).toBe(true);
    },
  );
});

describe("list of teams, after an import that failed", () => {
  beforeEach(() => {
    saveSharedTeam(db, CADETE_B);
  });

  it("RF-126 E-090: after a save that fails the list shows the save message as an alert above the buttons, and nothing was created", async () => {
    await openList();
    const before = dumpOf(db);
    await pushImport();
    await failImport(db, "save");
    expectMessage(SAVE_FAILED);
    expectBannerNotOverlay();
    expect(
      inTreeOrder(
        [screen.getByRole("alert"), button(NEW_TEAM), button(IMPORT_TEAM)],
        wholeScreen(),
      ),
    ).toEqual([0, 1, 2]);
    expect(dumpOf(db)).toEqual(before);
    expect(screen.queryByText("Alevín A")).toBeNull();
  });

  it("RF-126 E-099: after a failed read of the list of teams it shows that the data could not be opened and not the save message, and nothing was created", async () => {
    await openList();
    const before = dumpOf(db);
    await pushImport();
    await failImport(db, "read");
    expectMessage(OPEN_FAILED);
    expect(screen.queryByText(SAVE_FAILED)).toBeNull();
    expect(isOverlay(screen.getByRole("alert"))).toBe(false);
    expect(dumpOf(db)).toEqual(before);
    expect(screen.queryByText("Alevín A")).toBeNull();
  });

  it("RF-118 RF-126: after a successful import and Back, the list shows the new team and no message", async () => {
    await openList();
    await press(IMPORT_TEAM);
    await camera.show(codeFor(ELEVEN));
    await pressImport();
    expect(screen).toHavePathname(`/teams/${teamIdOf(db, "Alevín A")}`);
    await testRouter.back();
    expect(screen).toHavePathname("/");
    expect(screen.getByText("Alevín A")).toBeOnTheScreen();
    expectNoMessage();
  });
});
