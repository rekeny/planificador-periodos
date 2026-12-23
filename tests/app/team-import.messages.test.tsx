// T021 of spec 003 (RF-121, RF-122, E-084, E-085, E-086, D94): a code that cannot be imported says
// why over the reader, which keeps reading, and creates nothing. The screen draws no message yet:
// red.
import { fireEvent, screen } from "expo-router/testing-library";

import type { AppDatabase } from "@/data/database-types";
import { camera } from "../support/camera-double";
import { good, withField } from "../support/team-code-raw";
import type { Raw } from "../support/team-code-raw";
import { codeOf } from "../support/team-code-fixtures";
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
  NEWER_VERSION,
  NOT_A_TEAM,
} from "../support/team-import-messages";
import { expectQuestion } from "../support/team-import-name-in-use";
import {
  expectSummary,
  newDevice,
  openImport,
  playersMessage,
  pressImport,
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

beforeEach(() => {
  db = newDevice();
  saveSharedTeam(db, CADETE_B);
});
afterEach(() => {
  jest.restoreAllMocks();
});

const REFUSED: [string, string, string][] = [
  ["a web address", WEB_ADDRESS, NOT_A_TEAM],
  ["a code of version 2", VERSION_2, NEWER_VERSION],
];

describe("import screen, a code that cannot be imported", () => {
  it.each(REFUSED)(
    "RF-121 RF-122 E-084 E-086 D94: %s shows its message over the same reader, which keeps reading, and creates nothing; a code of a team shown next gives the summary with no message",
    async (_what, code, message) => {
      await openImport();
      const before = dumpOf(db);
      // A code the camera cannot read delivers no text, and nothing is said.
      expectNoMessage();
      const permissionReads = camera.reads();
      await camera.show(code);
      expectMessage(message);
      expectReaderOpen();
      // The reader was not taken down and mounted again.
      expect(camera.reads()).toBe(permissionReads);
      expect(dumpOf(db)).toEqual(before);
      await camera.show(codeFor(ELEVEN));
      expectSummary("Alevín A", playersMessage(11));
      expectNoMessage();
      expect(dumpOf(db)).toEqual(before);
      await pressImport();
      expect(screen).toHavePathname(`/teams/${teamIdOf(db, "Alevín A")}`);
      expectNoMessage();
    },
  );

  it.each(REFUSED)(
    "RF-121 RF-122 E-084 E-086: after %s, a code with a name in use gives the name question with no message",
    async (_what, code, message) => {
      await openImport();
      await camera.show(code);
      expectMessage(message);
      await camera.show(codeFor(CADETE_B));
      expectQuestion("Cadete B", "Cadete B (2)");
      expectNoMessage();
    },
  );

  it.each(REFUSED)(
    "RF-121 RF-122: after %s, a press on the message does not take it away",
    async (_what, code, message) => {
      await openImport();
      await camera.show(code);
      await fireEvent.press(screen.getByText(message));
      expectMessage(message);
      expectReaderOpen();
    },
  );
});

const coded = (team: Raw): string => codeOf(JSON.stringify(team));

const NOT_VALID: [string, Raw][] = [
  ["the number «07»", withField("number", "07")],
  ["a team name of 41 characters", withField("teamName", "a".repeat(41))],
  ["a player name of 41 characters", withField("playerName", "a".repeat(41))],
  ["a format of 5 periods", withField("format", 5)],
  ["a space at the end of the team name", withField("teamName", "Alevín A ")],
  ["a space at the start of the category", withField("category", " 2014")],
  ["a space at the end of a player name", withField("playerName", "Juan ")],
];

describe("import screen, a code with data that are not valid", () => {
  it.each(NOT_VALID)(
    "RF-121 E-085: with %s it says it is not a team and creates nothing; the same code with valid data gives the summary",
    async (_what, team) => {
      await openImport();
      const before = dumpOf(db);
      await camera.show(coded(team));
      expectMessage(NOT_A_TEAM);
      expectReaderOpen();
      expect(dumpOf(db)).toEqual(before);
      await camera.show(coded(good()));
      expectSummary("Alevín A", playersMessage(2));
      expectNoMessage();
    },
  );
});
