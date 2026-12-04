// T016 of spec 002 (RF-105, RF-106, E-052, E-054): the hint on how to unlock, on the assembled match
// screen with Jest fake timers. A press on anything blocked while locked (a cell tapped or held, or
// one of the five greyed buttons) shows «Pantalla bloqueada. Mantén pulsado “Desbloquear” para
// desbloquearla.» and reads it aloud with `AccessibilityInfo.announceForAccessibility`; it is gone
// 3,000 ms after the last blocked press, and at once when the screen is unlocked. Unlike T015's
// tests, the hook of the lock is NOT wrapped here: the real `onLockedPress` shows the hint. The
// layout, the rotation, the unmount and the scroll are in match-screen.lock.hint.layout.test.tsx;
// leaving the match is T017. The shared steps are in tests/support/match-screen-lock.ts.
import { screen } from "expo-router/testing-library";
import { AccessibilityInfo } from "react-native";

import type { ColumnKey } from "@/domain/column";
import { longPress } from "../support/cell-long-press";
import {
  ADD,
  PHONE,
  REMOVE_OVERTIME,
  TABLET,
  UNDO,
  cellState,
  openPlan,
  pressButton,
  tap,
} from "../support/match-screen-grid";
import { advance, pressLock } from "../support/match-screen-lock";
import { seedsOf } from "../support/match-screen-warnings";
import { JUAN, marksIn } from "../support/match-view-warnings";
import { lightRedCells } from "../support/warning-reading";
import { watchHintTimers } from "../support/hint-timers";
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

// The text written once, with its curly quotes: the Spanish is pinned here (D74).
const HINT =
  "Pantalla bloqueada. Mantén pulsado “Desbloquear” para desbloquearla.";
const CALL_UP = "Convocatoria";
const EDIT = "Editar";
const FIVE = [UNDO, ADD, REMOVE_OVERTIME, CALL_UP, EDIT];

const hintShown = (): boolean => screen.queryByText(HINT) !== null;

let announce: jest.SpyInstance;

beforeEach(() => {
  jest.useFakeTimers();
  // The jest setup of React Native may already replace this function by a mock, which keeps its calls.
  announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
  announce.mockClear();
  announce.mockImplementation(() => undefined);
});
afterEach(async () => {
  jest.restoreAllMocks();
  jest.useRealTimers();
  await restoreWindow();
});

describe("match screen, locked: the hint", () => {
  it("RF-105 E-052: locked, a tap on Jugador 1's empty P1 shows the hint, reads it aloud once and leaves the cell empty; 3,000 ms later it is gone", async () => {
    await setWindow(PHONE.width, PHONE.height);
    await openPlan(9);
    await pressLock();
    expect(hintShown()).toBe(false);
    expect(announce).not.toHaveBeenCalled();
    await tap("Jugador 1", "P1");
    expect(cellState("Jugador 1", "P1")).toBe("empty");
    expect(hintShown()).toBe(true);
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith(HINT);
    await advance(3000);
    expect(hintShown()).toBe(false);
    expect(announce).toHaveBeenCalledTimes(1);
  });

  it("RF-105: the hint is still shown at 2,999 ms and gone at 3,000 ms", async () => {
    await setWindow(PHONE.width, PHONE.height);
    await openPlan(9);
    await pressLock();
    await tap("Jugador 1", "P1");
    await advance(2999);
    expect(hintShown()).toBe(true);
    await advance(1);
    expect(hintShown()).toBe(false);
  });

  it("RF-105: a second blocked tap at 2,000 ms keeps the hint until 5,000 ms and reads it aloud again", async () => {
    await setWindow(PHONE.width, PHONE.height);
    await openPlan(9);
    const timers = watchHintTimers();
    await pressLock();
    await tap("Jugador 1", "P1");
    await advance(2000);
    await tap("Jugador 2", "P3");
    expect(announce).toHaveBeenCalledTimes(2);
    expect(announce).toHaveBeenLastCalledWith(HINT);
    expect(timers.pending()).toBe(1);
    await advance(2999);
    expect(hintShown()).toBe(true);
    await advance(1);
    expect(hintShown()).toBe(false);
  });

  it("RF-105: the hint is on the screen once, however many blocked presses there are", async () => {
    await setWindow(PHONE.width, PHONE.height);
    await openPlan(9);
    const timers = watchHintTimers();
    await pressLock();
    for (let press = 0; press < 10; press += 1) await tap("Jugador 1", "P1");
    expect(screen.queryAllByText(HINT)).toHaveLength(1);
    expect(timers.pending()).toBe(1);
  });
});

describe("match screen, locked: what shows the hint", () => {
  it.each([
    ["a tablet, the buttons in the native header", TABLET],
    ["a phone in portrait, the toolbar and the body", PHONE],
  ])(
    "RF-105 E-054: on %s, each of «Deshacer» (no history), «Añadir prórroga», «Quitar prórroga», «Convocatoria» and «Editar» shows the hint and reads it aloud",
    async (_name, size) => {
      await setWindow(size.width, size.height);
      await openPlan(9, [], { overtimeCount: 1 });
      await pressLock();
      let presses = 0;
      for (const name of FIVE) {
        await pressButton(name);
        presses += 1;
        expect({ name, shown: hintShown() }).toEqual({ name, shown: true });
        expect(announce).toHaveBeenCalledTimes(presses);
        await advance(3000);
        expect(hintShown()).toBe(false);
      }
    },
  );

  // E-043: Juan (the first player) has an X in P1, P2, P3, P4 and P6; his P5 is light red and his
  // whole row is in red.
  const E043 = [
    ...seedsOf(marksIn(JUAN, ["P1", "P2", "P3", "P4", "P6"])),
    [1, "P1", "starter"] as const,
  ];

  it.each([
    ["a tap on a marked cell of a row in red", "Jugador 1", "P1"],
    ["a tap on the last marked cell of a row in red", "Jugador 1", "P6"],
    ["a tap on a marked cell of a row that is not in red", "Jugador 2", "P1"],
    ["a tap on a light red cell", "Jugador 1", "P5"],
    ["a tap on an empty cell of another row", "Jugador 2", "P3"],
  ])(
    "RF-105 E-052: %s shows the hint and leaves the grid as it was",
    async (_name, player, column) => {
      await setWindow(PHONE.width, PHONE.height);
      await openPlan(10, E043);
      expect(lightRedCells()).toContain("Jugador 1, P5");
      await pressLock();
      const before = cellState(player, column);
      await tap(player, column);
      expect(hintShown()).toBe(true);
      expect(announce).toHaveBeenCalledTimes(1);
      expect(cellState(player, column)).toBe(before);
    },
  );

  it.each<[string, number, ColumnKey]>([
    ["a marked cell", 0, "P1"],
    ["an empty cell", 1, "P2"],
  ])(
    "RF-105 E-053: a long press on %s shows the hint, opens no menu and reads it aloud once",
    async (_name, row, column) => {
      await setWindow(PHONE.width, PHONE.height);
      const s = await openPlan(9, [[0, "P1", "starter"]]);
      await pressLock();
      await longPress(s.entryIds[row] ?? 0, column);
      expect(hintShown()).toBe(true);
      expect(announce).toHaveBeenCalledTimes(1);
      expect(s.store.getState().pending).toBeNull();
    },
  );
});
