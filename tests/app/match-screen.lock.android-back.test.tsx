// T017 of spec 002 (RF-103, RF-105, RF-108, RF-110, E-055, E-061): the Android Back button and
// gesture on a locked match screen. Jest runs as iOS and React Native's `BackHandler` does nothing
// there, so the listeners are recorded by the double of tests/support/back-handler-double.ts, which
// presses Back as Android does (the last registered first, stopping at the first that returns
// `true`). While locked and focused the listener of the screen consumes the press and shows the hint,
// also when the match screen is the only route and the router would let the app close (P-09); a
// screen on top handles Back itself; unlocked, the press is the router's, as in spec 001. Real
// src/app routes through renderRouter with the real session store on the in-memory database and
// Jest fake timers. The steps are in tests/support/match-screen-leave.ts.
import { fireEvent, screen, testRouter } from "expo-router/testing-library";

import { installBackHandlerDouble } from "../support/back-handler-double";
import { removeButtons, startSession } from "../support/call-up-screen";
import { spyOnSession } from "../support/duplicate-grid";
import {
  HINT,
  hintShown,
  spyOnAnnounce,
  unlockByHolding,
} from "../support/match-screen-leave";
import { PHONE, cellState, openPlan, tap } from "../support/match-screen-grid";
import { isLockedLook, pressLock } from "../support/match-screen-lock";
import { savedCallUp } from "../support/match-session-call-up";
import { squadSpecs } from "../support/match-session-fixtures";
import { openFromTeam, pressCallUp } from "../support/match-undo-routes";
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

let announce: jest.SpyInstance;

beforeEach(async () => {
  jest.useFakeTimers();
  announce = spyOnAnnounce();
  await setWindow(PHONE.width, PHONE.height);
});
afterEach(async () => {
  jest.restoreAllMocks();
  jest.useRealTimers();
  await restoreWindow();
});

describe("match screen, locked: Android Back", () => {
  it("RF-103 RF-105 E-055: locked, Back is consumed by the first listener called, which keeps the grid on top and locked, shows and reads aloud the hint, with the session open and the Undo history as it was", async () => {
    const back = installBackHandlerDouble();
    const s = startSession(squadSpecs(9));
    const { close } = spyOnSession(s.store);
    await openFromTeam(s);
    await tap("Jugador 1", "P1");
    await pressLock();
    const history = s.store.getState().history;
    const press = await back.press();
    expect(press.results).toEqual([true]);
    expect(press.exited).toBe(false);
    expect(screen).toHavePathname(`/matches/${s.matchId}`);
    expect(isLockedLook()).toBe(true);
    expect(s.store.getState().locked).toBe(true);
    expect(hintShown()).toBe(true);
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith(HINT);
    expect(close).not.toHaveBeenCalled();
    expect(s.store.getState().status).toBe("open");
    expect(s.store.getState().history).toEqual(history);
    expect(cellState("Jugador 1", "P1")).toBe("starter");
  });

  it("RF-103 RF-105: Back pressed twice in a row is consumed both times, and the hint is read aloud each time", async () => {
    const back = installBackHandlerDouble();
    const s = startSession(squadSpecs(9));
    await openFromTeam(s);
    await pressLock();
    expect((await back.press()).consumed).toBe(true);
    expect(screen).toHavePathname(`/matches/${s.matchId}`);
    expect((await back.press()).consumed).toBe(true);
    expect(screen).toHavePathname(`/matches/${s.matchId}`);
    expect(isLockedLook()).toBe(true);
    expect(screen.queryAllByText(HINT)).toHaveLength(1);
    expect(announce).toHaveBeenCalledTimes(2);
  });

  it("RF-103 RF-108: after unlocking, Back goes back to the team screen as in spec 001 and the session closes", async () => {
    const back = installBackHandlerDouble();
    const s = startSession(squadSpecs(9));
    await openFromTeam(s);
    await pressLock();
    await back.press();
    expect(screen).toHavePathname(`/matches/${s.matchId}`);
    await unlockByHolding();
    expect(hintShown()).toBe(false);
    const press = await back.press();
    expect(press.consumed).toBe(true);
    expect(screen).toHavePathname(`/teams/${s.teamId}`);
    expect(s.store.getState().status).not.toBe("open");
  });

  it("RF-103 RF-110 E-061: locked, the window turns and Back is still consumed", async () => {
    const back = installBackHandlerDouble();
    const s = startSession(squadSpecs(9));
    await openFromTeam(s);
    await pressLock();
    await setWindow(PHONE.height, PHONE.width);
    const press = await back.press();
    expect(press.results).toEqual([true]);
    expect(screen).toHavePathname(`/matches/${s.matchId}`);
    expect(isLockedLook()).toBe(true);
    expect(hintShown()).toBe(true);
  });
});

describe("match screen as the only route, locked: Android Back", () => {
  it("RF-103 RF-110: locked, Back is consumed by the screen's listener before the router's is reached, so the app is not closed", async () => {
    const back = installBackHandlerDouble();
    const s = await openPlan(9);
    await pressLock();
    const press = await back.press();
    expect(press.exited).toBe(false);
    expect(press.results).toEqual([true]);
    expect(screen).toHavePathname(`/matches/${s.matchId}`);
    expect(isLockedLook()).toBe(true);
    expect(hintShown()).toBe(true);
    expect(announce).toHaveBeenCalledWith(HINT);
    expect(s.store.getState().status).toBe("open");
    // The router's own listener is registered (at the root) but was never called: ours came first.
    expect(back.listeners()).toBeGreaterThan(press.results.length);
  });

  it("RF-103 RF-110: unlocked, Back is not consumed and no hint shows: the router's behaviour of spec 001 stays (nothing to go back to, the app closes)", async () => {
    const back = installBackHandlerDouble();
    const s = await openPlan(9);
    const press = await back.press();
    expect(press.exited).toBe(true);
    expect(press.results.every((handled) => !handled)).toBe(true);
    expect(screen).toHavePathname(`/matches/${s.matchId}`);
    expect(hintShown()).toBe(false);
    expect(announce).not.toHaveBeenCalled();
  });

  it("RF-103 RF-108: lock, unlock, Back: not consumed, and the lock leaves nothing behind", async () => {
    const back = installBackHandlerDouble();
    await openPlan(9);
    await pressLock();
    await unlockByHolding();
    const press = await back.press();
    expect(press.exited).toBe(true);
    expect(hintShown()).toBe(false);
  });
});

describe("match screen, locked, with another screen on top: Android Back", () => {
  it("RF-103: the call-up pushed over the locked grid changes nothing (the store refuses); Back from it lands on the grid, still locked, where our listener is registered again and consumes Back", async () => {
    const back = installBackHandlerDouble();
    const s = startSession(squadSpecs(9));
    await openFromTeam(s);
    await pressLock();
    const whileFocused = back.listeners();
    const savedBefore = savedCallUp(s.db, s.matchId);
    const history = s.store.getState().history;
    // The interface cannot reach the call-up while locked: the test pushes the route, as a defence in depth.
    await testRouter.push(`/matches/${s.matchId}/call-up`);
    await screen.findAllByRole("button", { name: /Quitar de la convocatoria/ });
    expect(back.listeners()).toBe(whileFocused - 1);
    expect(removeButtons()).toHaveLength(9);
    const [first] = removeButtons();
    if (first === undefined) throw new Error("No remove button");
    await fireEvent.press(first);
    expect(removeButtons()).toHaveLength(9);
    expect(savedCallUp(s.db, s.matchId)).toEqual(savedBefore);
    expect(s.store.getState().history).toEqual(history);
    const fromCallUp = await back.press();
    expect(fromCallUp.consumed).toBe(true);
    expect(screen).toHavePathname(`/matches/${s.matchId}`);
    expect(isLockedLook()).toBe(true);
    expect(back.listeners()).toBe(whileFocused);
    const fromGrid = await back.press();
    expect(fromGrid.results).toEqual([true]);
    expect(screen).toHavePathname(`/matches/${s.matchId}`);
    expect(hintShown()).toBe(true);
  });

  it("RF-103: the call-up opened by its button before locking, then locked back on the grid: the listener is registered only for the focused grid", async () => {
    const back = installBackHandlerDouble();
    const s = startSession(squadSpecs(9));
    await openFromTeam(s);
    const unlockedCount = back.listeners();
    await pressCallUp();
    await testRouter.back();
    expect(back.listeners()).toBe(unlockedCount);
    await pressLock();
    expect((await back.press()).results).toEqual([true]);
    expect(screen).toHavePathname(`/matches/${s.matchId}`);
    expect(hintShown()).toBe(true);
  });
});
