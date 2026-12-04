// T017 of spec 002 (RF-103, RF-105, RF-108, RF-110, E-055, E-061): while the match screen is locked,
// `router.back()` (what the header back button and the iOS swipe-back both end in) does not leave
// it: the grid stays on top and locked, the hint is shown and read aloud, the session stays open
// and the Undo history is as it was; the header back button is greyed with `headerTintColor`; and
// after unlocking, leaving works as in spec 001 and the match reopens unlocked (the lock is never
// saved). Android Back is in match-screen.lock.android-back.test.tsx. Real src/app routes through
// renderRouter with the real match session store on the in-memory database and Jest fake timers
// (the hold of «Desbloquear» and the 3,000 ms of the hint). The steps are in
// tests/support/match-screen-leave.ts. What Jest cannot prove (the native swipe-back and the native
// back button through `preventNativeDismiss`) is in T019 and T020.
import { act, screen, testRouter, waitFor } from "expo-router/testing-library";
import { router } from "expo-router";

import { redirectSystemPath } from "@/app/+native-intent";
import { LOCKED_TEXT } from "@/ui/theme/grid-colors";
import { startSession } from "../support/call-up-screen";
import {
  gridsInStack,
  openAppAt,
  pushGrid,
  spyOnSession,
} from "../support/duplicate-grid";
import {
  HINT,
  headerTint,
  hintShown,
  spyOnAnnounce,
  unlockByHolding,
} from "../support/match-screen-leave";
import {
  PHONE,
  UNDO,
  cellState,
  pressButton,
  tap,
} from "../support/match-screen-grid";
import {
  isLockedLook,
  lockButtons,
  pressLock,
} from "../support/match-screen-lock";
import { squadSpecs } from "../support/match-session-fixtures";
import {
  openFromTeam,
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

describe("match screen, locked: leaving with the router's back", () => {
  it("RF-103 RF-105 E-055: locked, back keeps the grid on top and locked, shows and reads aloud the hint, keeps the session open and the Undo history as it was", async () => {
    const s = startSession(squadSpecs(9));
    const { close } = spyOnSession(s.store);
    await openFromTeam(s);
    await tap("Jugador 1", "P1");
    await tap("Jugador 2", "P1");
    await pressLock();
    const history = s.store.getState().history;
    const view = s.store.getState().view;
    expect(history).toHaveLength(2);
    expect(hintShown()).toBe(false);
    await testRouter.back();
    expect(screen).toHavePathname(`/matches/${s.matchId}`);
    expect(isLockedLook()).toBe(true);
    expect(s.store.getState().locked).toBe(true);
    expect(hintShown()).toBe(true);
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith(HINT);
    expect(close).not.toHaveBeenCalled();
    expect(s.store.getState().status).toBe("open");
    expect(s.store.getState().history).toEqual(history);
    expect(s.store.getState().view).toBe(view);
    expect(cellState("Jugador 2", "P1")).toBe("starter");
  });

  it("RF-103 RF-105: back pressed twice quickly leaves the grid on top, still locked, with one hint", async () => {
    const s = startSession(squadSpecs(9));
    await openFromTeam(s);
    await pressLock();
    // Both presses are made before the screen has changed, as two quick taps on the back button.
    await act(async () => {
      router.back();
      router.back();
    });
    expect(screen).toHavePathname(`/matches/${s.matchId}`);
    expect(isLockedLook()).toBe(true);
    expect(hintShown()).toBe(true);
    expect(screen.queryAllByText(HINT)).toHaveLength(1);
    expect(s.store.getState().status).toBe("open");
  });

  it("RF-103 RF-108: after unlocking, back leaves the match for the team screen and the session closes", async () => {
    const s = startSession(squadSpecs(9));
    const { close } = spyOnSession(s.store);
    await openFromTeam(s);
    await pressLock();
    await testRouter.back();
    expect(screen).toHavePathname(`/matches/${s.matchId}`);
    await unlockByHolding();
    await testRouter.back();
    expect(screen).toHavePathname(`/teams/${s.teamId}`);
    expect(close).toHaveBeenCalledTimes(1);
    expect(s.store.getState().status).not.toBe("open");
  });

  it("RF-103: two grids of the same match in the stack, locked: back from the top one is blocked, and the lower one is still under it", async () => {
    const s = startSession(squadSpecs(9));
    const app = await openAppAt(s.db, "/");
    await screen.findByText("Alevín A");
    await pushGrid(s.matchId);
    await testRouter.push("/matches");
    await testRouter.push(`/matches/${s.matchId}`);
    await showGrid();
    expect(gridsInStack(app)).toEqual([String(s.matchId), String(s.matchId)]);
    await pressLock();
    await testRouter.back();
    expect(screen).toHavePathname(`/matches/${s.matchId}`);
    expect(gridsInStack(app)).toHaveLength(2);
    expect(isLockedLook()).toBe(true);
    expect(hintShown()).toBe(true);
    expect(s.store.getState().status).toBe("open");
  });
});

describe("match screen, locked: the header back button", () => {
  it("RF-103 RF-110: the tint of the header is LOCKED_TEXT while locked and the one it had before after unlocking", async () => {
    const s = startSession(squadSpecs(9));
    await openFromTeam(s);
    const unlockedTint = headerTint();
    expect(unlockedTint).not.toBe(LOCKED_TEXT);
    await pressLock();
    expect(headerTint()).toBe(LOCKED_TEXT);
    await unlockByHolding();
    expect(headerTint()).toBe(unlockedTint);
  });

  it("RF-103 RF-110 E-061: rotating the window while locked keeps the tint and the block", async () => {
    const s = startSession(squadSpecs(9));
    await openFromTeam(s);
    await pressLock();
    await setWindow(PHONE.height, PHONE.width);
    expect(headerTint()).toBe(LOCKED_TEXT);
    await testRouter.back();
    expect(screen).toHavePathname(`/matches/${s.matchId}`);
    expect(s.store.getState().locked).toBe(true);
    expect(hintShown()).toBe(true);
    await setWindow(PHONE.width, PHONE.height);
    expect(headerTint()).toBe(LOCKED_TEXT);
  });
});

describe("match screen, locked: sequences with leaving", () => {
  it("RF-109 RF-103: lock, back (blocked), unlock, «Deshacer»: the last mark made before locking is reverted", async () => {
    const s = startSession(squadSpecs(9));
    await openFromTeam(s);
    await tap("Jugador 1", "P1");
    await tap("Jugador 2", "P1");
    await pressLock();
    await testRouter.back();
    expect(screen).toHavePathname(`/matches/${s.matchId}`);
    await unlockByHolding();
    expect(undoButton()).toBeEnabled();
    await pressButton(UNDO);
    expect(cellState("Jugador 2", "P1")).toBe("empty");
    expect(cellState("Jugador 1", "P1")).toBe("starter");
  });

  it("RF-108: lock, unlock, back: it leaves and closes the session, and the match opened again is unlocked", async () => {
    const s = startSession(squadSpecs(9));
    await openFromTeam(s);
    await pressLock();
    await unlockByHolding();
    await testRouter.back();
    expect(screen).toHavePathname(`/teams/${s.teamId}`);
    expect(s.store.getState().status).not.toBe("open");
    await testRouter.push(`/matches/${s.matchId}`);
    await showGrid();
    await waitFor(() => expect(s.store.getState().status).toBe("open"));
    expect(s.store.getState().locked).toBe(false);
    expect(lockButtons()).toHaveLength(1);
    expect(headerTint()).not.toBe(LOCKED_TEXT);
    await tap("Jugador 1", "P1");
    expect(cellState("Jugador 1", "P1")).toBe("starter");
  });
});

describe("links received while the app runs, over a locked match screen", () => {
  // Only the link that starts the app is followed (SEC-S11-1), so no link can open another screen
  // over the locked grid. The first row is the screen a link could try to put on top of the grid.
  it.each(["/matches/1/call-up", "/matches/1/edit", "/matches/2", "/", "/x"])(
    "RF-103: a link to %s that arrives while the app is running is ignored",
    (path) => {
      expect(redirectSystemPath({ path, initial: false })).toBeNull();
    },
  );

  it("RF-103: the link that starts the app is still followed", () => {
    expect(redirectSystemPath({ path: "/matches/1", initial: true })).toBe(
      "/matches/1",
    );
  });
});
