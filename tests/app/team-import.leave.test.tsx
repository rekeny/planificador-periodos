// T018 of spec 003 (RF-118, RF-119, RF-120, RF-123, E-087, E-088): leaving the import screen
// without importing, the app going to the background with the summary open, and a denied camera.
// Android Back uses the back handler double of spec 002. A code that cannot be imported draws
// nothing until T021, so these tests only look at what is saved. The route does not exist yet: red.
import { screen, testRouter } from "expo-router/testing-library";

import type { AppDatabase } from "@/data/database-types";
import { installBackHandlerDouble } from "../support/back-handler-double";
import type { BackHandlerDouble } from "../support/back-handler-double";
import { camera } from "../support/camera-double";
import { DENIED, OPEN_SETTINGS } from "../support/team-code-reader-screen";
import {
  CADETE_B,
  codeFor,
  ELEVEN,
  VERSION_2,
  WEB_ADDRESS,
} from "../support/team-import-fixtures";
import {
  expectBackOnList,
  expectNoSummary,
  expectSummary,
  isReading,
  newDevice,
  openImport,
  playersMessage,
  pressImport,
  pushImport,
  teamIdOf,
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
let back: BackHandlerDouble;

beforeEach(() => {
  db = newDevice();
  saveSharedTeam(db, CADETE_B);
  back = installBackHandlerDouble();
});
afterEach(() => {
  jest.restoreAllMocks();
});

const WAYS: [string, () => Promise<void>][] = [
  ["the header back button", async () => testRouter.back()],
  [
    "Android Back",
    async () => {
      expect((await back.press()).exited).toBe(false);
    },
  ],
];

const READS: [string, string[]][] = [
  ["no code read", []],
  ["a web address read", [WEB_ADDRESS]],
  ["a code of a newer version read", [VERSION_2]],
];

describe("import screen, leaving it", () => {
  it.each(
    WAYS.flatMap(([way, leave]) =>
      READS.map(([what, codes]) => [way, what, leave, codes] as const),
    ),
  )(
    "RF-120 E-088: with %s, with %s, it goes back to the list and creates nothing; the next visit reads a code as usual",
    async (_way, _what, leave, codes) => {
      await openImport();
      const before = dumpOf(db);
      for (const code of codes) await camera.show(code);
      expectNoSummary();
      expect(isReading()).toBe(true);
      await leave();
      expectBackOnList();
      expect(dumpOf(db)).toEqual(before);
      await pushImport();
      expect(isReading()).toBe(true);
      await camera.show(codeFor(ELEVEN));
      expectSummary("Alevín A", playersMessage(11));
    },
  );
});

describe("import screen, the app in the background", () => {
  it("RF-123: with the summary open, to the background and back, it is still open, nothing is saved and «Importar» still imports once", async () => {
    await openImport();
    const before = dumpOf(db);
    await camera.show(codeFor(ELEVEN));
    for (const state of ["inactive", "background", "active"] as const) {
      await camera.appState(state);
    }
    expectSummary("Alevín A", playersMessage(11));
    expect(isReading()).toBe(false);
    expect(dumpOf(db)).toEqual(before);
    await pressImport();
    expect(screen).toHavePathname(`/teams/${teamIdOf(db, "Alevín A")}`);
  });
});

describe("import screen, the camera denied", () => {
  it("RF-118 RF-119 E-087: it shows the reader's message and «Abrir ajustes», asks nothing about a team and creates nothing", async () => {
    camera.setPermission("denied");
    await openImport();
    const before = dumpOf(db);
    expect(screen.getByText(DENIED)).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: OPEN_SETTINGS }),
    ).toBeOnTheScreen();
    expect(camera.views()).toBe(0);
    expectNoSummary();
    await testRouter.back();
    expectBackOnList();
    expect(dumpOf(db)).toEqual(before);
  });
});
