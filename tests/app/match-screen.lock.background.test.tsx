// T017 of spec 002 (RF-108, E-060): the app going to the background and coming back, or the device
// sleeping, keeps the match screen locked: the lock is a flag of the session store and nothing the
// app does on `AppState` changes it. Jest has no real background: the test calls every `AppState`
// "change" listener that the screens registered with each state, as the system would. If no screen
// listens, the lock is still the same afterwards, which is the invariant (E-060: this is checked
// only in Jest; the device check is T020). Real src/app routes through renderRouter with the real
// match session store on the in-memory database and Jest fake timers.
import { act, screen } from "expo-router/testing-library";
import { AppState, type AppStateStatus } from "react-native";

import { LOCKED_TEXT } from "@/ui/theme/grid-colors";
import {
  spyOnAnnounce,
  headerTint,
  hintShown,
} from "../support/match-screen-leave";
import { PHONE, cellState, openPlan, tap } from "../support/match-screen-grid";
import {
  HOLD_MS,
  advance,
  holdUnlock,
  liftFinger,
  isLockedLook,
  lockButtons,
  pressLock,
} from "../support/match-screen-lock";
import { savedMarks } from "../support/match-session-marks";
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

let appStateSpy: jest.SpyInstance;

beforeEach(async () => {
  jest.useFakeTimers();
  spyOnAnnounce();
  // The real `addEventListener` still runs: the spy only remembers what the screens registered.
  appStateSpy = jest.spyOn(AppState, "addEventListener");
  await setWindow(PHONE.width, PHONE.height);
});
afterEach(async () => {
  jest.restoreAllMocks();
  jest.useRealTimers();
  await restoreWindow();
});

/** Calls every "change" listener the app registered with the state, as the system does. */
async function changeAppState(state: AppStateStatus): Promise<void> {
  const listeners = appStateSpy.mock.calls
    .filter(([type]) => type === "change")
    .map(([, listener]) => listener as (next: AppStateStatus) => void);
  await act(async () => {
    for (const listener of listeners) listener(state);
  });
}

describe("match screen, locked: background and sleep", () => {
  it("RF-108 E-060: locked, the app goes to the background and comes back: still locked, with the same view and the Undo history intact", async () => {
    const s = await openPlan(9);
    await tap("Jugador 1", "P1");
    await pressLock();
    const view = s.store.getState().view;
    const history = s.store.getState().history;
    await changeAppState("background");
    expect(s.store.getState().locked).toBe(true);
    await changeAppState("active");
    expect(s.store.getState().locked).toBe(true);
    expect(isLockedLook()).toBe(true);
    expect(headerTint()).toBe(LOCKED_TEXT);
    expect(s.store.getState().view).toBe(view);
    expect(s.store.getState().history).toEqual(history);
    expect(s.store.getState().status).toBe("open");
    expect(savedMarks(s.db, s.matchId)).toHaveLength(1);
  });

  it("RF-108 E-060: locked, the app sleeps for ten minutes of fake time in the background: still locked, a tap is still refused and holding «Desbloquear» still unlocks", async () => {
    const s = await openPlan(9);
    await pressLock();
    await changeAppState("background");
    await advance(10 * 60 * 1000);
    await changeAppState("inactive");
    await changeAppState("active");
    expect(isLockedLook()).toBe(true);
    await tap("Jugador 1", "P1");
    expect(cellState("Jugador 1", "P1")).toBe("empty");
    expect(savedMarks(s.db, s.matchId)).toEqual([]);
    await holdUnlock(HOLD_MS, false);
    expect(lockButtons()).toHaveLength(1);
    await liftFinger();
    expect(s.store.getState().locked).toBe(false);
  });

  it("RF-108 E-060: the app goes to the background while the hint is showing: the hint ends on time and the screen stays locked", async () => {
    await openPlan(9);
    await pressLock();
    await tap("Jugador 1", "P1");
    expect(hintShown()).toBe(true);
    await changeAppState("background");
    await changeAppState("active");
    await advance(3000);
    expect(hintShown()).toBe(false);
    expect(isLockedLook()).toBe(true);
    expect(screen.queryAllByRole("button", { name: "Bloquear" })).toHaveLength(
      0,
    );
  });

  it("RF-108 E-060: unlocked, going to the background and back leaves it unlocked and marking works", async () => {
    const s = await openPlan(9);
    await changeAppState("background");
    await changeAppState("active");
    expect(s.store.getState().locked).toBe(false);
    expect(lockButtons()).toHaveLength(1);
    await tap("Jugador 1", "P1");
    expect(cellState("Jugador 1", "P1")).toBe("starter");
  });
});
