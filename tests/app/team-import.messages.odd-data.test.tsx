// T021 of spec 003 (RF-121, E-084, D94, D128): odd texts from the camera, the same text read over
// and over, and what is read never shown or logged. The screen draws no message yet: red.
import { screen } from "expo-router/testing-library";

import type { AppDatabase } from "@/data/database-types";
import { camera } from "../support/camera-double";
import { createdTeamImports } from "../support/mock-app-stores";
import { codeOf } from "../support/team-code-fixtures";
import { spyOnConsole } from "../support/team-code-reader-screen";
import {
  CADETE_B,
  codeFor,
  DAMAGED,
  ELEVEN,
} from "../support/team-import-fixtures";
import {
  expectMessage,
  expectNoMessage,
  expectReaderOpen,
  NEWER_VERSION,
  NOT_A_TEAM,
} from "../support/team-import-messages";
import {
  expectSummary,
  newDevice,
  openImport,
  playersMessage,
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

const GOOD = codeFor(ELEVEN);

const ODD: [string, string][] = [
  ["a team's code cut in half", GOOD.slice(0, Math.floor(GOOD.length / 2))],
  ["an empty text", ""],
  ["a text of 3,000 characters", "x".repeat(3000)],
  ["3,000 characters that start as a code", `PLANPER:1:${"a".repeat(2990)}`],
  ["a damaged code", DAMAGED],
];

describe("import screen, odd texts from the camera", () => {
  it.each(ODD)(
    "RF-121 E-084: %s says it is not a team, creates nothing and leaves the reader reading",
    async (_what, text) => {
      await openImport();
      const before = dumpOf(db);
      const logged = spyOnConsole();
      await camera.show(text);
      expectMessage(NOT_A_TEAM);
      expectReaderOpen();
      expect(dumpOf(db)).toEqual(before);
      expect(logged()).toEqual([]);
      await camera.show(GOOD);
      expectSummary("Alevín A", playersMessage(11));
      expectNoMessage();
    },
  );

  it("RF-121: the same code read 60 times in a row leaves one message, the same step and the same reader, with no error", async () => {
    await openImport();
    const before = dumpOf(db);
    const logged = spyOnConsole();
    const permissionReads = camera.reads();
    for (let time = 0; time < 60; time += 1) await camera.show(DAMAGED);
    expectMessage(NOT_A_TEAM);
    expectReaderOpen();
    expect(createdTeamImports()).toHaveLength(1);
    expect(createdTeamImports()[0]?.getState().step).toEqual({
      kind: "reading",
      message: "notATeam",
    });
    expect(camera.reads()).toBe(permissionReads);
    expect(dumpOf(db)).toEqual(before);
    expect(logged()).toEqual([]);
  });
});

const SECRET: [string, string, string][] = [
  [
    "a web address with a child's name",
    "https://example.com/?nombre=Ana",
    NOT_A_TEAM,
  ],
  [
    "a damaged code",
    codeFor({ ...ELEVEN, name: "Secreta" }).replace("Mateo", "Matea"),
    NOT_A_TEAM,
  ],
  [
    "a code with data that are not valid",
    codeOf('["Secreta","",5,[["Secreta","7",1]]]'),
    NOT_A_TEAM,
  ],
  [
    "a code of a newer version",
    'PLANPER:2:00000000:["Secreta"]',
    NEWER_VERSION,
  ],
];

/** Everything that was read and must appear nowhere. */
const HIDDEN = ["example.com", "nombre=Ana", "Secreta", "PLANPER"];

/**
 * Every string of the drawn tree, in its texts and in any prop of any element. Walked by hand: the
 * navigation's props hold circular objects, which `JSON.stringify` refuses.
 */
function stringsIn(value: unknown, seen = new Set<unknown>()): string[] {
  if (typeof value === "string") return [value];
  if (typeof value !== "object" || value === null || seen.has(value)) return [];
  seen.add(value);
  return Object.entries(value)
    .filter(([key]) => key !== "_owner")
    .flatMap(([, inner]) => stringsIn(inner, seen));
}

describe("import screen, what was read", () => {
  it.each(SECRET)(
    "RF-121: with %s, only the fixed message appears: nothing read is in a text or a label, and nothing is logged",
    async (_what, text, message) => {
      await openImport();
      const logged = spyOnConsole();
      await camera.show(text);
      expectMessage(message);
      // The whole tree with every prop: texts, labels, hints and the header's title.
      const drawn = stringsIn(screen.toJSON());
      expect(drawn).toContain(message);
      expect(drawn).toContain("Importar equipo");
      expect(
        drawn.filter((one) => HIDDEN.some((part) => one.includes(part))),
      ).toEqual([]);
      expect(logged()).toEqual([]);
    },
  );
});
