// T019 of spec 003 (RF-118, S17; decided by Fernando, 2026-12-23): a double tap on «Importar equipo»
// opens one import screen, so one camera preview (`expo-camera` allows only one active), and the
// button works again, still guarded, after the coach comes back.
import { fireEvent, screen, testRouter } from "expo-router/testing-library";

import type { AppDatabase } from "@/data/database-types";
import { installBackHandlerDouble } from "../support/back-handler-double";
import type { BackHandlerDouble } from "../support/back-handler-double";
import { camera } from "../support/camera-double";
import { CADETE_B, codeFor, ELEVEN } from "../support/team-import-fixtures";
import {
  expectBackOnList,
  isReading,
  newDevice,
  openList,
  pressCancel,
  pressImport,
} from "../support/team-import-screen";
import {
  button,
  expectMessage,
  failImport,
  FAILURES,
  IMPORT_TEAM,
  press,
} from "../support/team-list-import";
import { saveSharedTeam } from "../support/team-share-fixtures";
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
let back: BackHandlerDouble;

beforeEach(() => {
  db = newDevice();
  back = installBackHandlerDouble();
});
afterEach(() => {
  jest.restoreAllMocks();
});

/** Both presses of each kind of double tap. */
const DOUBLE_TAPS: [string, () => Promise<void>][] = [
  [
    "one press after the other",
    async () => {
      const importing = button(IMPORT_TEAM);
      await press(IMPORT_TEAM);
      // The same button, now under the import screen: the finger was already on its way.
      await fireEvent.press(importing);
    },
  ],
  [
    "both presses before the screen is drawn again",
    async () => pressTwiceAtOnce(button(IMPORT_TEAM)),
  ],
];

/** One import screen with one camera view over the list, and nothing else under it. */
async function expectOneImportScreen(): Promise<void> {
  expect(screen).toHavePathname("/teams/import");
  expect(camera.views()).toBe(1);
  expect(isReading()).toBe(true);
}

/** One Back from the import screen is enough to be on the list again. */
async function expectOneBackToList(): Promise<void> {
  await testRouter.back();
  expectBackOnList();
}

/** Every way from the import screen back to the list of teams. */
const RETURNS: [string, () => Promise<void>][] = [
  ["the header back button", async () => testRouter.back()],
  [
    "Android Back",
    async () => {
      expect((await back.press()).exited).toBe(false);
    },
  ],
  [
    "«Cancelar»",
    async () => {
      await camera.show(codeFor(ELEVEN));
      await pressCancel();
    },
  ],
  ["a failed save", async () => failImport(db, "save")],
  ["a failed read", async () => failImport(db, "read")],
  [
    "an import and Back",
    async () => {
      await camera.show(codeFor(ELEVEN));
      await pressImport();
      await testRouter.back();
    },
  ],
];

describe("list of teams, a double tap on «Importar equipo»", () => {
  it.each(
    DOUBLE_TAPS.flatMap(([how, tap]) =>
      [false, true].map(
        (withTeam) =>
          [how, withTeam ? "a team" : "no team", tap, withTeam] as const,
      ),
    ),
  )(
    "RF-118: %s, with %s, opens one import screen with one camera, and one Back returns to the list",
    async (_how, _teams, tap, withTeam) => {
      if (withTeam) saveSharedTeam(db, CADETE_B);
      await openList();
      await tap();
      await expectOneImportScreen();
      await expectOneBackToList();
    },
  );

  it.each(
    DOUBLE_TAPS.flatMap(([how, tap]) =>
      FAILURES.map(([failure, text]) => [how, failure, tap, text] as const),
    ),
  )(
    "RF-118: %s, with the message of a failed %s on the list, which the first press clears, opens one import screen",
    async (_how, failure, tap, text) => {
      saveSharedTeam(db, CADETE_B);
      await openList();
      await press(IMPORT_TEAM);
      await failImport(db, failure);
      expectMessage(text);
      await tap();
      await expectOneImportScreen();
      await expectOneBackToList();
    },
  );

  it.each(RETURNS)(
    "RF-118: after coming back with %s, the button works again and a double tap still opens one screen",
    async (_way, comeBack) => {
      saveSharedTeam(db, CADETE_B);
      await openList();
      await press(IMPORT_TEAM);
      await comeBack();
      expect(screen).toHavePathname("/");
      expect(camera.views()).toBe(0);
      await pressTwiceAtOnce(button(IMPORT_TEAM));
      await expectOneImportScreen();
      await expectOneBackToList();
    },
  );
});
