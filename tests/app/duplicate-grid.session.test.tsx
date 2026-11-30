// SMALL-11 (F-SMALL-9), part 2: the match session and its Undo history are kept while another grid
// of the same match is still in the stack; only removing the last one closes it (RF-057). The
// second grid is stacked with the real `router.push`, as the link of the investigation does. Real
// src/app routes through renderRouter with the real match session store on the in-memory database;
// only expo-sqlite, the splash screen, initializeDatabase and the store getters of
// `@/state/app-stores` are doubles.
import { screen, testRouter } from "expo-router/testing-library";

import {
  removeButtons,
  startSession,
  type Session,
} from "../support/call-up-screen";
import {
  gridsInStack,
  openGridOverTeam,
  pushGrid,
  spyOnSession,
} from "../support/duplicate-grid";
import { pressEdit, seedDetails } from "../support/match-details";
import { NOT_FOUND, secondMatchOf } from "../support/match-focus-restore";
import { squadSpecs } from "../support/match-session-fixtures";
import { savedMarks } from "../support/match-session-marks";
import {
  PHONE,
  UNDO,
  cellState,
  pressButton,
  tap,
} from "../support/match-screen-grid";
import {
  pressCallUp,
  showGrid,
  undoButton,
} from "../support/match-undo-routes";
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

const BETWEEN = [
  {
    route: "call-up",
    screenName: "the call-up",
    open: pressCallUp,
    expectContent: (): void => expect(removeButtons()).toHaveLength(9),
  },
  {
    route: "edit",
    screenName: "the details",
    open: async (): Promise<void> => {
      await pressEdit();
      await screen.findByLabelText("Local");
    },
    expectContent: (): void =>
      expect(screen.getByLabelText("Local").props.value).toBe("Águilas"),
  },
] as const;

/** «Deshacer» on the grid in front empties that cell and keeps the others as they are. */
async function undoEmpties(player: string): Promise<void> {
  expect(undoButton()).toBeEnabled();
  await pressButton(UNDO);
  expect(cellState(player, "P1")).toBe("empty");
}

describe("a second grid of the open match", () => {
  it("RF-057 F-SMALL-9: opened with router.push, marked and removed with Back, the same match is shown, the session was never closed and «Deshacer» removes the marks of both grids one by one", async () => {
    const s = startSession(squadSpecs(9));
    const { open, close } = spyOnSession(s.store);
    const app = await openGridOverTeam(s);
    await tap("Jugador 1", "P1");
    await pushGrid(s.matchId);
    expect(gridsInStack(app)).toHaveLength(2);
    await tap("Jugador 2", "P1");
    await testRouter.back();
    expect(screen).toHavePathname(`/matches/${s.matchId}`);
    expect(gridsInStack(app)).toEqual([String(s.matchId)]);
    expect(close).not.toHaveBeenCalled();
    expect(open).toHaveBeenCalledTimes(1);
    expect(cellState("Jugador 2", "P1")).toBe("starter");
    await undoEmpties("Jugador 2");
    expect(cellState("Jugador 1", "P1")).toBe("starter");
    await undoEmpties("Jugador 1");
    expect(undoButton()).toBeDisabled();
    expect(savedMarks(s.db, s.matchId)).toEqual([]);
  });

  it.each(BETWEEN)(
    "RF-057 F-SMALL-9: stacked over $screenName and removed with Back, the screen below still shows the match, and back on the grid «Deshacer» removes the mark",
    async ({ route, open: openBetween, expectContent }) => {
      const s = seedDetails();
      const { close } = spyOnSession(s.store);
      const app = await openGridOverTeam(s);
      await tap("Jugador 1", "P1");
      await openBetween();
      await pushGrid(s.matchId);
      expect(gridsInStack(app)).toHaveLength(2);
      await testRouter.back();
      expect(screen).toHavePathname(`/matches/${s.matchId}/${route}`);
      expect(screen.queryByText(NOT_FOUND)).toBeNull();
      expectContent();
      expect(close).not.toHaveBeenCalled();
      expect(s.store.getState().status).toBe("open");
      expect(s.store.getState().history).toHaveLength(1);
      await testRouter.back();
      await showGrid();
      expect(cellState("Jugador 1", "P1")).toBe("starter");
      await undoEmpties("Jugador 1");
      expect(savedMarks(s.db, s.matchId)).toEqual([]);
    },
  );
});

/** Grids of match A, of match B and of match A again, from the bottom to the top. */
async function stackABA(s: Session) {
  const other = secondMatchOf(s, 8);
  const app = await openGridOverTeam(s);
  await pushGrid(other);
  await pushGrid(s.matchId);
  expect(gridsInStack(app)).toEqual([s.matchId, other, s.matchId].map(String));
  return other;
}

describe("the last grid of a match", () => {
  it("RF-057 F-SMALL-9: with grids of match A, match B and match A, removing the top one does not close the session of A, and removing B, the only grid of B, closes the session of B", async () => {
    const s = startSession(squadSpecs(9));
    const { close } = spyOnSession(s.store);
    const other = await stackABA(s);
    await testRouter.back();
    await showGrid();
    expect(close).not.toHaveBeenCalled();
    expect(s.store.getState().view?.matchId).toBe(other);
    await testRouter.back();
    await showGrid();
    expect(close).toHaveBeenCalledTimes(1);
    expect(s.store.getState().view?.matchId).toBe(s.matchId);
  });

  it.each([
    { grids: "one grid", extra: 0 },
    { grids: "two grids, both removed", extra: 1 },
    { grids: "three grids, all removed", extra: 2 },
  ])(
    "RF-057: going back out of the match after opening $grids closes the session and empties the history, also the next time it is opened",
    async ({ extra }) => {
      const s = startSession(squadSpecs(9));
      await openGridOverTeam(s);
      for (let i = 0; i < extra; i += 1) await pushGrid(s.matchId);
      await tap("Jugador 1", "P1");
      for (let i = 0; i <= extra; i += 1) await testRouter.back();
      expect(screen).toHavePathname(`/teams/${s.teamId}`);
      expect(s.store.getState().status).toBe("closed");
      expect(s.store.getState().history).toEqual([]);
      await pushGrid(s.matchId);
      expect(undoButton()).toBeDisabled();
      expect(cellState("Jugador 1", "P1")).toBe("starter");
      await tap("Jugador 2", "P1");
      expect(undoButton()).toBeEnabled();
      await testRouter.back();
      expect(s.store.getState().status).toBe("closed");
      expect(s.store.getState().history).toEqual([]);
    },
  );
});
