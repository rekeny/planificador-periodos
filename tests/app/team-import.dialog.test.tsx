// T018 of spec 003 (RF-123, RF-129, E-089): the summary dialog of the import screen. The count it
// gives, the name it shows, that it closes only with its buttons, and the four sizes of rule 4 of
// tasks.md (configuration only: Jest has no layout engine). The route does not exist yet: red.
import { act, screen } from "expo-router/testing-library";

import type { AppDatabase } from "@/data/database-types";
import { listPlayers } from "@/data/player-repository";
import type { SharedTeam } from "@/domain/team-code";
import { camera } from "../support/camera-double";
import { pressBack, tapOutside } from "../support/choice-dialog-harness";
import { player } from "../support/team-code-fixtures";
import { HINT } from "../support/team-code-reader-screen";
import { codeFor, ELEVEN, handCode } from "../support/team-import-fixtures";
import {
  expectSummary,
  newDevice,
  ONE_PLAYER,
  openImport,
  playersMessage,
  pressImport,
  teamIdOf,
} from "../support/team-import-screen";
import { dumpOf } from "../support/team-share-fixtures";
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

/** A team with that many players, each with a one-letter name so that 200 still fit in a code. */
function squadOf(count: number): SharedTeam {
  return {
    name: "Alevín A",
    category: null,
    defaultFormat: 6,
    players: Array.from({ length: count }, (_, index) =>
      player("A", String((index % 99) + 1)),
    ),
  };
}

describe("summary, the number of players", () => {
  it.each([
    [0, playersMessage(0)],
    [1, ONE_PLAYER],
    [2, playersMessage(2)],
    [200, playersMessage(200)],
  ])(
    "RF-123: a team with %i players says so, and «Importar» creates that many",
    async (count, message) => {
      await openImport();
      // A team of 200 is larger than the sender's limit, but the reader accepts it.
      await camera.show(handCode(squadOf(count)));
      expectSummary("Alevín A", message);
      await pressImport();
      const teamId = teamIdOf(db, "Alevín A");
      expect(listPlayers(db, teamId)).toHaveLength(count);
      expect(screen).toHavePathname(`/teams/${teamId}`);
    },
  );
});

describe("summary, the name", () => {
  it.each([
    "Los «niños» {{count}}",
    "Alevín {{name}} $& $1",
    `<b>A & B</b> "x" 'y' /z`,
    "Áéíóúüñ Ññ ¿Cadete? ¡Sí! Benjamín Alevín",
  ])("RF-123: the title shows «%s» exactly as it is", async (name) => {
    expect(name.length).toBeLessThanOrEqual(40);
    await openImport();
    await camera.show(codeFor({ ...ELEVEN, name }));
    expectSummary(name, playersMessage(11));
  });
});

describe("summary, it closes only with its buttons", () => {
  it.each([
    ["a tap outside the card", tapOutside],
    ["the Android Back button (onRequestClose)", pressBack],
  ])(
    "RF-123 E-089: %s does nothing: the summary stays and nothing is created",
    async (_what, close) => {
      await openImport();
      const before = dumpOf(db);
      await camera.show(codeFor(ELEVEN));
      await act(async () => close());
      expectSummary("Alevín A", playersMessage(11));
      expect(screen).toHavePathname("/teams/import");
      expect(dumpOf(db)).toEqual(before);
    },
  );
});

describe("import screen, the four sizes", () => {
  it.each([
    [375, 667],
    [667, 375],
    [1024, 768],
    [768, 1024],
  ])(
    "RF-123 RF-129: at %i × %i it shows the reader with its hint, and then the whole summary",
    async (width, height) => {
      await setWindow(width, height);
      await openImport();
      expect(camera.views()).toBe(1);
      expect(screen.getByText(HINT)).toBeOnTheScreen();
      await camera.show(codeFor(ELEVEN));
      expectSummary("Alevín A", playersMessage(11));
    },
  );
});
