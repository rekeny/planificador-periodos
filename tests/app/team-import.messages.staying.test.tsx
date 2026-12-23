// T021 of spec 003 (RF-120, RF-121, RF-122, E-088, D128; rule 13 of tasks.md): how long a message
// over the reader stays. No timer removes it and nothing removes it while the coach stays on the
// reader; a code of the other kind replaces it, and leaving the reader forgets it. The screen draws
// no message yet: red.
import { act, screen, testRouter } from "expo-router/testing-library";

import type { AppDatabase } from "@/data/database-types";
import { installBackHandlerDouble } from "../support/back-handler-double";
import type { BackHandlerDouble } from "../support/back-handler-double";
import { camera } from "../support/camera-double";
import {
  CADETE_B,
  codeFor,
  ELEVEN,
  VERSION_2,
  WEB_ADDRESS,
} from "../support/team-import-fixtures";
import {
  expectMessage,
  expectNoMessage,
  expectReaderOpen,
  HINT,
  NEWER_VERSION,
  NOT_A_TEAM,
} from "../support/team-import-messages";
import {
  expectBackOnList,
  expectSummary,
  newDevice,
  openImport,
  playersMessage,
  pressCancel,
  topScreenTexts,
} from "../support/team-import-screen";
import { IMPORT_TEAM, press } from "../support/team-list-import";
import { dumpOf, saveSharedTeam } from "../support/team-share-fixtures";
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
let back: BackHandlerDouble;

beforeEach(() => {
  db = newDevice();
  saveSharedTeam(db, CADETE_B);
  back = installBackHandlerDouble();
});
afterEach(async () => {
  jest.restoreAllMocks();
  await restoreWindow();
});

const tenMinutes = () => act(async () => jest.advanceTimersByTime(TEN_MINUTES));

const KINDS: [string, string, string, string, string][] = [
  ["a web address", WEB_ADDRESS, NOT_A_TEAM, VERSION_2, NEWER_VERSION],
  ["a code of version 2", VERSION_2, NEWER_VERSION, WEB_ADDRESS, NOT_A_TEAM],
];

describe("import screen, how long the message stays", () => {
  it.each(KINDS)(
    "RF-121 RF-122: after %s the message is still there ten minutes later; a code of the other kind replaces it, and that one stays too",
    async (_what, code, message, otherCode, otherMessage) => {
      await openImport();
      await camera.show(code);
      expectMessage(message);
      await tenMinutes();
      expectMessage(message);
      await camera.show(otherCode);
      expectMessage(otherMessage);
      await tenMinutes();
      expectMessage(otherMessage);
      expectReaderOpen();
    },
  );

  it.each(KINDS)(
    "RF-121 RF-122: after %s the message stays with the app sent to the background and back, and with the device turned",
    async (_what, code, message) => {
      await openImport();
      await camera.show(code);
      for (const state of ["inactive", "background", "active"] as const) {
        await camera.appState(state);
        expectMessage(message);
      }
      await setWindow(667, 375);
      expectMessage(message);
      await setWindow(375, 667);
      expectMessage(message);
      expectReaderOpen();
    },
  );

  it("RF-121 RF-122: a web address, version 2, a web address and then a team: each shows its own message and the summary shows none; after «Cancelar», a new «Importar equipo» starts with no message", async () => {
    await openImport();
    const before = dumpOf(db);
    await camera.show(WEB_ADDRESS);
    expectMessage(NOT_A_TEAM);
    await camera.show(VERSION_2);
    expectMessage(NEWER_VERSION);
    await camera.show(WEB_ADDRESS);
    expectMessage(NOT_A_TEAM);
    await camera.show(codeFor(ELEVEN));
    expectSummary("Alevín A", playersMessage(11));
    expectNoMessage();
    await pressCancel();
    expectBackOnList();
    expectNoMessage();
    expect(dumpOf(db)).toEqual(before);
    await press(IMPORT_TEAM);
    expectNoMessage();
    expectReaderOpen();
    expect(topScreenTexts()).toEqual([HINT]);
  });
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

describe("import screen, leaving it with a message showing", () => {
  it.each(
    WAYS.flatMap(([way, leave]) =>
      KINDS.map(
        ([what, code, message]) => [way, what, leave, code, message] as const,
      ),
    ),
  )(
    "RF-120 E-088 RF-121 RF-122: with %s, after %s, it goes back to the list and creates nothing; the next visit shows no message",
    async (_way, _what, leave, code, message) => {
      await openImport();
      const before = dumpOf(db);
      await camera.show(code);
      expectMessage(message);
      await leave();
      expectBackOnList();
      expectNoMessage();
      expect(dumpOf(db)).toEqual(before);
      await press(IMPORT_TEAM);
      expect(screen).toHavePathname("/teams/import");
      expectNoMessage();
      expect(topScreenTexts()).toEqual([HINT]);
    },
  );
});
