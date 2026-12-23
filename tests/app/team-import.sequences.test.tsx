// T018 of spec 003 (RF-123, RF-126, E-067): several imports in a row and buttons pressed twice.
// The route does not exist yet: red.
import {
  act,
  fireEvent,
  screen,
  testRouter,
} from "expo-router/testing-library";

import type { AppDatabase } from "@/data/database-types";
import { listPlayers } from "@/data/player-repository";
import { camera } from "../support/camera-double";
import { presentations } from "../support/screen-presentation";
import { CADETE_B, codeFor, ELEVEN } from "../support/team-import-fixtures";
import {
  CANCEL,
  expectBackOnList,
  IMPORT,
  newDevice,
  openImport,
  pressImport,
  pushImport,
  teamIdOf,
  teamNames,
} from "../support/team-import-screen";
import { dumpOf } from "../support/team-share-fixtures";
import { pressTwiceAtOnce } from "../support/team-share-screen";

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

const playerNames = (teamId: number): string[] =>
  listPlayers(db, teamId)
    .map((one) => one.name)
    .sort();

/** As `pressTwiceAtOnce`, on two buttons: both handlers run before anything is drawn again. */
async function pressBoth(
  one: ReturnType<typeof screen.getByRole> | undefined,
  other: ReturnType<typeof screen.getByRole> | undefined,
): Promise<void> {
  if (one === undefined || other === undefined) {
    throw new Error("A button is missing");
  }
  await act(async () => {
    await Promise.all([fireEvent.press(one), fireEvent.press(other)]);
  });
}

describe("import screen, two imports in a row", () => {
  it("RF-126 E-067: two teams, each with its own players, both in the list in their place by name", async () => {
    await openImport();
    await camera.show(codeFor(CADETE_B));
    await pressImport();
    await testRouter.back();
    expectBackOnList();
    await pushImport();
    await camera.show(codeFor(ELEVEN));
    await pressImport();
    await testRouter.back();
    expectBackOnList();
    expect(teamNames(db)).toEqual(["Alevín A", "Cadete B"]);
    expect(
      screen
        .getAllByText(/^(Alevín A|Cadete B)$/)
        .map((node) => node.props.children),
    ).toEqual(["Alevín A", "Cadete B"]);
    expect(playerNames(teamIdOf(db, "Cadete B"))).toEqual(["Ana", "Juan"]);
    expect(playerNames(teamIdOf(db, "Alevín A"))).toEqual(
      ELEVEN.players.map((one) => one.name).sort(),
    );
  });
});

describe("import screen, buttons pressed twice", () => {
  it.each([
    ["«Importar» twice", IMPORT, IMPORT],
    ["«Importar» and «Cancelar»", IMPORT, CANCEL],
  ])(
    "RF-126: %s in the same tick creates one team and leaves the coach on its screen",
    async (_what, first, second) => {
      await openImport();
      await camera.show(codeFor(ELEVEN));
      const buttons = [first, second].map((name) =>
        screen.getByRole("button", { name }),
      );
      await pressBoth(buttons[0], buttons[1]);
      expect(teamNames(db)).toEqual(["Alevín A"]);
      expect(screen).toHavePathname(`/teams/${teamIdOf(db, "Alevín A")}`);
      expect(presentations()).toEqual(["push", "push"]);
      expect(camera.views()).toBe(0);
    },
  );

  it("RF-123: «Cancelar» twice in the same tick goes back once, with nothing created", async () => {
    await openImport();
    const before = dumpOf(db);
    await camera.show(codeFor(ELEVEN));
    await pressTwiceAtOnce(screen.getByRole("button", { name: CANCEL }));
    expectBackOnList();
    expect(dumpOf(db)).toEqual(before);
  });
});
