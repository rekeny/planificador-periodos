// T019 of spec 003 (RF-129, E-068; rule 4 of tasks.md): the list of teams with its two buttons and
// the import screen with the summary open, in the assembled app at 375 × 667 and 667 × 375 (phone)
// and 1024 × 768 and 768 × 1024 (tablet). Jest has no layout engine, so these tests check the
// configuration: both buttons are there, can be pressed and share one row. The geometry is checked
// on devices (T022, T027).
import { screen } from "expo-router/testing-library";

import type { AppDatabase } from "@/data/database-types";
import { camera } from "../support/camera-double";
import { headerConfigs } from "../support/screen-reading";
import { CADETE_B, codeFor, ELEVEN } from "../support/team-import-fixtures";
import {
  CANCEL,
  expectSummary,
  IMPORT,
  newDevice,
  openList,
  playersMessage,
  TITLE,
} from "../support/team-import-screen";
import {
  button,
  IMPORT_TEAM,
  NEW_TEAM,
  press,
} from "../support/team-list-import";
import { saveSharedTeam } from "../support/team-share-fixtures";
import { ancestorsOf, styleOf } from "../support/team-share-screen";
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

const SIZES = [
  ["a phone in portrait", 375, 667],
  ["a phone in landscape", 667, 375],
  ["a tablet in landscape", 1024, 768],
  ["a tablet in portrait", 768, 1024],
] as const;

let db: AppDatabase;

beforeEach(() => {
  db = newDevice();
});
afterEach(async () => {
  jest.restoreAllMocks();
  await restoreWindow();
});

function expectBothInOneRow(): void {
  const create = button(NEW_TEAM);
  const importing = button(IMPORT_TEAM);
  expect(create).toBeEnabled();
  expect(importing).toBeEnabled();
  const row = ancestorsOf(create).find((up) =>
    ancestorsOf(importing).includes(up),
  );
  if (row === undefined) throw new Error("The buttons share no view");
  expect(styleOf(row).flexDirection).toBe("row");
}

describe("«Importar equipo» in the assembled screens", () => {
  it.each(SIZES)(
    "RF-129 E-068: on %s, the list shows «Nuevo equipo» and «Importar equipo» in one row, with no team",
    async (_kind, width, height) => {
      await setWindow(width, height);
      await openList();
      expectBothInOneRow();
    },
  );

  it.each(SIZES)(
    "RF-129 E-068: on %s, the list shows «Nuevo equipo» and «Importar equipo» in one row, with a team",
    async (_kind, width, height) => {
      saveSharedTeam(db, CADETE_B);
      await setWindow(width, height);
      await openList();
      expectBothInOneRow();
    },
  );

  it.each(SIZES)(
    "RF-129 E-068: on %s, the import screen reached from the list shows the summary with its title, message and both buttons",
    async (_kind, width, height) => {
      await setWindow(width, height);
      await openList();
      await press(IMPORT_TEAM);
      await camera.show(codeFor(ELEVEN));
      expect(headerConfigs().at(-1)?.title).toBe(TITLE);
      expectSummary("Alevín A", playersMessage(11));
      expect(screen.getByRole("button", { name: IMPORT })).toBeEnabled();
      expect(screen.getByRole("button", { name: CANCEL })).toBeEnabled();
    },
  );
});
