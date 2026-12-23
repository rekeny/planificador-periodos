// T020 of spec 003 (RF-129, E-068; rule 4 of tasks.md): the name question in the assembled app at
// 375 × 667 and 667 × 375 (phone) and 1024 × 768 and 768 × 1024 (tablet). Jest has no layout engine,
// so these tests check the configuration: the whole question is drawn, with nothing cut and both
// buttons able to be pressed. The geometry is checked on devices (T022, T027).
import { screen } from "expo-router/testing-library";

import type { AppDatabase } from "@/data/database-types";
import { camera } from "../support/camera-double";
import { CUT_36, NAME_40 } from "../support/imported-team-name-fixtures";
import { CADETE_B, codeFor, ELEVEN } from "../support/team-import-fixtures";
import { CANCEL, newDevice, openList } from "../support/team-import-screen";
import {
  CREATE,
  expectQuestion,
  questionMessage,
  questionTitle,
} from "../support/team-import-name-in-use";
import { IMPORT_TEAM, press } from "../support/team-list-import";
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

let db: AppDatabase;

beforeEach(() => {
  db = newDevice();
});
afterEach(async () => {
  jest.restoreAllMocks();
  await restoreWindow();
});

describe("name question in the assembled screen", () => {
  it.each([
    ["a phone in portrait", 375, 667],
    ["a phone in landscape", 667, 375],
    ["a tablet in landscape", 1024, 768],
    ["a tablet in portrait", 768, 1024],
  ])(
    "RF-127 RF-129 E-068: on %s, a name of 40 characters shows the whole title and message, not cut, and both buttons",
    async (_kind, width, height) => {
      saveSharedTeam(db, { ...CADETE_B, name: NAME_40 });
      await setWindow(width, height);
      await openList();
      await press(IMPORT_TEAM);
      await camera.show(codeFor({ ...ELEVEN, name: NAME_40 }));
      expectQuestion(NAME_40, `${CUT_36} (2)`);
      for (const text of [
        questionTitle(NAME_40),
        questionMessage(`${CUT_36} (2)`),
      ]) {
        expect(screen.getByText(text).props.numberOfLines).toBeUndefined();
      }
      expect(screen.getByRole("button", { name: CREATE })).toBeEnabled();
      expect(screen.getByRole("button", { name: CANCEL })).toBeEnabled();
    },
  );
});
