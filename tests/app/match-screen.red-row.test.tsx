// T007 of spec 002 (RF-101, RF-111, E-043, E-046, E-064): the legend line of the row in red and what a
// screen reader reads for the name of a player in red, on the real match screen. Real src/app routes
// through renderRouter with the real match session store on the in-memory database; only expo-sqlite,
// the splash screen, initializeDatabase and the store getters are doubles (as match-screen.warnings).
// The label is read as tests/support/warning-reading.ts describes (`readAs`). Window: a phone.
import { screen } from "expo-router/testing-library";

import { PHONE, openPlan, tap } from "../support/match-screen-grid";
import { seedsOf } from "../support/match-screen-warnings";
import { JUAN, marksIn } from "../support/match-view-warnings";
import {
  LEGEND_TEXT,
  legendTexts,
  readAs,
  readingOf,
  redPlayers,
} from "../support/warning-reading";
import { restoreWindow, setWindow } from "../support/window-size";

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

beforeEach(async () => setWindow(PHONE.width, PHONE.height));
afterEach(async () => restoreWindow());

// E-043: 6 periods, 10 players, Juan (the first of the call-up) with an X in P1, P2, P3, P4 and P6.
const E043 = seedsOf(marksIn(JUAN, ["P1", "P2", "P3", "P4", "P6"]));
const RED = { startsWithName: true, endsWithPhrase: true, phrases: 1 };
const ALONE = { startsWithName: true, endsWithPhrase: false, phrases: 0 };

/** What is read for the name of a player now, queried again each time (the tree is rebuilt). */
const readFor = (name: string) =>
  readingOf(readAs(screen.getByText(name)), name);

describe("match screen, the row in red for a screen reader and in the legend", () => {
  it("RF-101 RF-111 E-043 E-064: Juan in red is read with the phrase, the others by their name alone, and the legend explains the row in red", async () => {
    await openPlan(10, E043);
    expect(redPlayers()).toEqual(["Jugador 1"]);
    expect(readFor("Jugador 1")).toEqual(RED);
    expect(readFor("Jugador 2")).toEqual(ALONE);
    expect(readAs(screen.getByText("Jugador 2"))).toBe("Jugador 2");
    expect(legendTexts()).toEqual([
      LEGEND_TEXT.lightRedCell,
      "Fila en rojo: no cumple la regla del tramo.",
      LEGEND_TEXT.incompletePeriod,
    ]);
  });

  it("RF-111 RF-101 E-064 E-046: tapping Juan's X in P4 takes the phrase off his name and the line off the legend, tapping it again puts both back", async () => {
    await openPlan(10, E043);
    expect(readFor("Jugador 1")).toEqual(RED);
    await tap("Jugador 1", "P4");
    expect(redPlayers()).toEqual([]);
    expect(readAs(screen.getByText("Jugador 1"))).toBe("Jugador 1");
    expect(legendTexts()).toEqual([
      LEGEND_TEXT.lightRedCell,
      LEGEND_TEXT.incompletePeriod,
    ]);
    await tap("Jugador 1", "P4");
    expect(readFor("Jugador 1")).toEqual(RED);
    expect(legendTexts()).toContain(LEGEND_TEXT.playerInRed);
  });

  it("RF-101 RF-111 E-045: a match where nobody is in red has no phrase on any name and no line for the row in red", async () => {
    await openPlan(10);
    for (let n = 1; n <= 10; n += 1) {
      expect(readAs(screen.getByText(`Jugador ${n}`))).toBe(`Jugador ${n}`);
    }
    expect(legendTexts()).toEqual([LEGEND_TEXT.incompletePeriod]);
  });
});
