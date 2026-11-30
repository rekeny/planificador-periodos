// SMALL-11 (F-SMALL-9), part 1: two quick presses on a match row create one grid, so one Back
// leaves the match (RF-057). Real src/app routes and router through renderRouter with the real
// match session store on the in-memory database; only expo-sqlite, the splash screen,
// initializeDatabase and the store getters of `@/state/app-stores` are doubles.
import { screen, testRouter } from "expo-router/testing-library";

import { createMatchesStore } from "@/state/matches-store";
import { startSession } from "../support/call-up-screen";
import {
  doublePressOnlyRow,
  gridsInStack,
  openAppAt,
} from "../support/duplicate-grid";
import { squadSpecs } from "../support/match-session-fixtures";
import { savedMarks } from "../support/match-session-marks";
import { PHONE, tap } from "../support/match-screen-grid";
import { undoButton } from "../support/match-undo-routes";
import { setMockMatchesStore } from "../support/mock-app-stores";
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

const LISTS = [
  { list: "«Todos los partidos»", urlOf: (): string => "/matches" },
  {
    list: "the team screen",
    urlOf: (teamId: number): string => `/teams/${teamId}`,
  },
] as const;

describe("two quick presses on a match row", () => {
  it.each(LISTS)(
    "RF-057 F-SMALL-9: two presses on a row of $list before the screen changes leave one grid in the stack, and after a mark one Back leaves the match",
    async ({ urlOf }) => {
      const s = startSession(squadSpecs(9));
      setMockMatchesStore(createMatchesStore(s.db));
      const url = urlOf(s.teamId);
      const app = await openAppAt(s.db, url);
      await doublePressOnlyRow();
      expect(gridsInStack(app)).toEqual([String(s.matchId)]);
      await tap("Jugador 1", "P1");
      expect(undoButton()).toBeEnabled();
      await testRouter.back();
      expect(screen).toHavePathname(url);
      expect(gridsInStack(app)).toEqual([]);
      expect(s.store.getState().status).toBe("closed");
      expect(s.store.getState().history).toEqual([]);
      expect(savedMarks(s.db, s.matchId)).toHaveLength(1);
    },
  );
});
