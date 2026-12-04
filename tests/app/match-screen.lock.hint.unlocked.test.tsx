// T016 of spec 002 (RF-105, RF-106): when the hint does NOT show, on the assembled match screen with
// Jest fake timers: unlocked, no press shows it or reads anything aloud; locking and unlocking by
// themselves show nothing; and unlocking while it shows hides it at once and clears its timer. The
// presses that do show it are in match-screen.lock.hint.test.tsx. The hook of the lock is not wrapped.
import { screen } from "expo-router/testing-library";
import { AccessibilityInfo } from "react-native";

import { longPress } from "../support/cell-long-press";
import { watchHintTimers } from "../support/hint-timers";
import {
  ADD,
  PHONE,
  UNDO,
  openPlan,
  pressButton,
  tap,
} from "../support/match-screen-grid";
import {
  advance,
  holdUnlock,
  isLockedLook,
  pressLock,
} from "../support/match-screen-lock";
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

const HINT =
  "Pantalla bloqueada. Mantén pulsado “Desbloquear” para desbloquearla.";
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

describe("match screen: when the hint does not show", () => {
  it("RF-105: unlocked, no press shows the hint and nothing is read aloud: a tap, «Deshacer» with no history, «Deshacer» with one, «Añadir prórroga» and a long press", async () => {
    await setWindow(PHONE.width, PHONE.height);
    const s = await openPlan(9, [[0, "P2", "starter"]]);
    await pressButton(UNDO);
    await tap("Jugador 1", "P1");
    await pressButton(UNDO);
    await longPress(s.entryIds[0] ?? 0, "P2");
    await pressButton(ADD);
    await advance(3000);
    expect(hintShown()).toBe(false);
    expect(announce).not.toHaveBeenCalled();
  });

  it("RF-105: locking and unlocking by themselves show no hint and read nothing aloud", async () => {
    await setWindow(PHONE.width, PHONE.height);
    await openPlan(9);
    await pressLock();
    await holdUnlock(2000);
    expect(isLockedLook()).toBe(false);
    expect(hintShown()).toBe(false);
    expect(announce).not.toHaveBeenCalled();
  });

  it("RF-105 RF-106: with the hint showing, holding «Desbloquear» for 2,000 ms hides it at once; locked again, it does not show until a blocked press, and then shows as usual", async () => {
    await setWindow(PHONE.width, PHONE.height);
    await openPlan(9);
    const timers = watchHintTimers();
    await pressLock();
    await tap("Jugador 1", "P1");
    expect(hintShown()).toBe(true);
    expect(timers.pending()).toBe(1);
    await holdUnlock(2000);
    expect(isLockedLook()).toBe(false);
    expect(hintShown()).toBe(false);
    expect(timers.pending()).toBe(0);
    await pressLock();
    expect(isLockedLook()).toBe(true);
    await advance(5000);
    expect(hintShown()).toBe(false);
    expect(announce).toHaveBeenCalledTimes(1);
    await tap("Jugador 1", "P1");
    expect(hintShown()).toBe(true);
    expect(announce).toHaveBeenCalledTimes(2);
    await advance(3000);
    expect(hintShown()).toBe(false);
  });
});
