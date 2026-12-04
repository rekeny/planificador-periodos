// T014 of spec 002 (RF-102, RF-109, RF-110, E-063): the sequences, the interruptions and the mistakes
// of the lock on the assembled match screen, with Jest fake timers: lock, unlock and lock again; a
// double press; «Deshacer» after a lock; the window turning while locked; and «Bloquear» pressed
// with a question or the cell menu open, which the store refuses. Same doubles as
// match-screen.lock.test.tsx; the shared steps are in tests/support/match-screen-lock.ts.
import { act, fireEvent, waitFor } from "expo-router/testing-library";

import { pressCancel } from "../support/choice-dialog-harness";
import { fillColumn } from "../support/match-session-marks";
import {
  CIRCLED_IN_4X,
  STARTER_OPTION,
  openMenu,
} from "../support/match-screen-menu";
import {
  ASKS,
  KINDS,
  dialog,
  hosts,
  openKind,
} from "../support/match-screen-questions";
import {
  PHONE,
  UNDO,
  buttonsNamed,
  cellState,
  dialogOpen,
  openPlan,
  pressButton,
  tap,
} from "../support/match-screen-grid";
import {
  HOLD_MS,
  LOCK,
  cornerShown,
  headerNames,
  holdUnlock,
  liftFinger,
  isLockedLook,
  lockButton,
  lockButtons,
  pressLock,
  toolbarNames,
  unlockButtons,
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

beforeEach(async () => {
  jest.useFakeTimers();
  await setWindow(PHONE.width, PHONE.height);
});
afterEach(async () => {
  jest.useRealTimers();
  await restoreWindow();
});

async function unlockByHolding(): Promise<void> {
  await holdUnlock(HOLD_MS, false);
  await waitFor(() => expect(lockButtons()).toHaveLength(1));
  await liftFinger();
}

describe("match screen, lock sequences", () => {
  it("RF-102: lock, unlock, lock again: locked again, with «Desbloquear» in the place", async () => {
    const s = await openPlan(9);
    await pressLock();
    await unlockByHolding();
    expect(s.store.getState().locked).toBe(false);
    await pressLock();
    expect(s.store.getState().locked).toBe(true);
    expect(isLockedLook()).toBe(true);
    expect(cornerShown()).toBe(true);
  });

  it("RF-102: two presses on «Bloquear» in a row are one lock, the second finds «Desbloquear» and does nothing", async () => {
    const s = await openPlan(9);
    const button = lockButton();
    await act(async () => {
      void fireEvent.press(button);
      void fireEvent.press(button);
    });
    expect(s.store.getState().locked).toBe(true);
    expect(unlockButtons()).toHaveLength(1);
    expect(lockButtons()).toHaveLength(0);
    await unlockByHolding();
    expect(s.store.getState().locked).toBe(false);
  });

  it("RF-109 E-058: mark Jugador 1's P1, lock, unlock and «Deshacer»: the P1 is empty again, and the lock did not touch «Deshacer»", async () => {
    const s = await openPlan(9);
    await tap("Jugador 1", "P1");
    const history = s.store.getState().history;
    expect(history).toHaveLength(1);
    await pressLock();
    expect(s.store.getState().history).toEqual(history);
    await unlockByHolding();
    expect(s.store.getState().history).toEqual(history);
    expect(buttonsNamed(UNDO)[0]).toBeEnabled();
    await pressButton(UNDO);
    expect(cellState("Jugador 1", "P1")).toBe("empty");
  });
});

describe("match screen, the window turns while locked", () => {
  it("RF-102 RF-110: locked at 768 × 1024, 1024 × 768 and back: still locked, «Desbloquear» in the header each time", async () => {
    await setWindow(768, 1024);
    const s = await openPlan(9);
    await pressLock();
    for (const [width, height] of [
      [1024, 768],
      [768, 1024],
    ] as const) {
      await setWindow(width, height);
      await waitFor(() => expect(headerNames()).toContain("Desbloquear"));
      expect(s.store.getState().locked).toBe(true);
      expect(cornerShown()).toBe(true);
      expect(toolbarNames()).toEqual([]);
    }
    await unlockByHolding();
    expect(headerNames()).toContain(LOCK);
  });

  it("RF-102 RF-110: locked at 375 × 667, the window becomes 667 × 375 and back: still locked, «Desbloquear» moves from the toolbar to the header and back, and its hold unlocks there", async () => {
    const s = await openPlan(9);
    await pressLock();
    expect(toolbarNames()).toContain("Desbloquear");
    await setWindow(667, 375);
    await waitFor(() => expect(headerNames()).toContain("Desbloquear"));
    expect(toolbarNames()).toEqual([]);
    expect(s.store.getState().locked).toBe(true);
    await setWindow(375, 667);
    await waitFor(() => expect(toolbarNames()).toContain("Desbloquear"));
    expect(headerNames()).toEqual([]);
    expect(s.store.getState().locked).toBe(true);
    await setWindow(667, 375);
    await waitFor(() => expect(headerNames()).toContain("Desbloquear"));
    await unlockByHolding();
    expect(s.store.getState().locked).toBe(false);
    expect(headerNames()).toContain(LOCK);
  });
});

describe("match screen, «Bloquear» with a question or a menu open", () => {
  it.each(KINDS)(
    "RF-102 E-063: with $name open a press on «Bloquear» does not lock and the question stays open; after «Cancelar» it locks",
    async (kind) => {
      const s = await openKind(kind);
      expect(hosts()).toHaveLength(1);
      await fireEvent.press(lockButton());
      expect(s.store.getState().locked).toBe(false);
      expect(s.store.getState().pending).not.toBeNull();
      expect(hosts()).toHaveLength(1);
      expect(cornerShown()).toBe(false);
      expect(dialog().getByText(kind.title)).toBeOnTheScreen();
      await pressCancel();
      expect(dialogOpen()).toBe(false);
      await pressLock();
      expect(s.store.getState().locked).toBe(true);
      expect(isLockedLook()).toBe(true);
    },
  );

  it("RF-102 E-063: with the cell menu open a press on «Bloquear» does not lock and the menu stays open; after «Cancelar» it locks", async () => {
    const s = await openMenu(CIRCLED_IN_4X);
    expect(dialog().getByText(STARTER_OPTION)).toBeOnTheScreen();
    await fireEvent.press(lockButton());
    expect(s.store.getState().locked).toBe(false);
    expect(dialog().getByText(STARTER_OPTION)).toBeOnTheScreen();
    await pressCancel();
    await pressLock();
    expect(s.store.getState().locked).toBe(true);
    expect(isLockedLook()).toBe(true);
  });

  it("RF-102 E-063: the question was not answered by the refused lock: «Entra de cambio» still works", async () => {
    const s = await openKind(ASKS);
    await fireEvent.press(lockButton());
    expect(s.store.getState().locked).toBe(false);
    await fireEvent.press(dialog().getByText("Entra de cambio"));
    expect(cellState("Jugador 1", "P2")).toBe("sub");
    expect(dialogOpen()).toBe(false);
  });
});

describe("match screen, «Bloquear» after a failed hold", () => {
  it("RF-102 RF-106: a column of marks and a short hold: the marks stay and the screen stays locked", async () => {
    const s = await openPlan(9, fillColumn("P1", [0, 1]));
    await pressLock();
    await holdUnlock(1999);
    expect(s.store.getState().locked).toBe(true);
    expect(cellState("Jugador 1", "P1")).toBe("starter");
    expect(cornerShown()).toBe(true);
  });
});
