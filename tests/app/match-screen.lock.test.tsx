// T014 of spec 002 (RF-102, RF-106, RF-107, RF-110, E-056, E-062): «Bloquear» and «Desbloquear» on
// the assembled match screen, with Jest fake timers. «Bloquear» is right after «Deshacer» (header
// on a tablet and on a phone in landscape, toolbar on a phone in portrait) and locks at once with no
// dialog; the corner of the grid reads «Pantalla bloqueada»; «Desbloquear», held 2,000 ms, unlocks.
// The store refuses every change while locked (T012), so a tap on a cell leaves it as it was. The
// sequences are in match-screen.lock.sequences.test.tsx and the layout in
// match-screen.lock.layout.test.tsx. The shared steps are in tests/support/match-screen-lock.ts.
import { fireEvent, waitFor } from "expo-router/testing-library";
import { Platform } from "react-native";

import { fillColumn, savedMarks } from "../support/match-session-marks";
import {
  ADD,
  PHONE,
  TABLET,
  UNDO,
  cellState,
  dialogOpen,
  openPlan,
  tap,
} from "../support/match-screen-grid";
import {
  HOLD_MS,
  LOCK,
  UNLOCK,
  advance,
  cornerShown,
  headerNames,
  holdUnlock,
  liftFinger,
  isLockedLook,
  lockButtons,
  pressLock,
  quickPress,
  toolbarNames,
  unlockButton,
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

// P1 has 3 X (rows 2 to 4) and «Jugador 1», the Ana of the examples, has an empty P1.
const P1_WITH_3 = fillColumn("P1", [1, 2, 3]);

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(async () => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  await restoreWindow();
});

async function lockAndCheck(s: Awaited<ReturnType<typeof openPlan>>) {
  const before = savedMarks(s.db, s.matchId);
  await pressLock();
  expect(isLockedLook()).toBe(true);
  expect(cornerShown()).toBe(true);
  expect(dialogOpen()).toBe(false);
  await tap("Jugador 1", "P1");
  expect(cellState("Jugador 1", "P1")).toBe("empty");
  expect(savedMarks(s.db, s.matchId)).toEqual(before);
}

describe("match screen, locking and unlocking", () => {
  it("RF-102 E-056: on a phone in portrait the toolbar reads «Deshacer», «Bloquear», «Añadir prórroga»; a press locks at once with no dialog, the corner says so, «Desbloquear» takes its place and a tap on an empty P1 changes nothing", async () => {
    await setWindow(PHONE.width, PHONE.height);
    const s = await openPlan(9, P1_WITH_3);
    expect(toolbarNames()).toEqual([UNDO, LOCK, ADD]);
    expect(cornerShown()).toBe(false);
    await lockAndCheck(s);
    expect(toolbarNames()).toEqual([UNDO, UNLOCK, ADD]);
    expect(s.store.getState().locked).toBe(true);
  });

  it("RF-102 E-056: «Bloquear» locks a match with no mark and no history", async () => {
    await setWindow(PHONE.width, PHONE.height);
    const s = await openPlan(9);
    expect(s.store.getState().history).toEqual([]);
    await pressLock();
    expect(s.store.getState().locked).toBe(true);
    expect(isLockedLook()).toBe(true);
  });

  it("RF-106 E-056: holding «Desbloquear» 1,000 ms leaves it locked; holding it 2,000 ms unlocks: «Bloquear» is back, the corner text is gone and the next tap marks an X", async () => {
    await setWindow(PHONE.width, PHONE.height);
    const s = await openPlan(9, P1_WITH_3);
    await pressLock();
    await holdUnlock(1000);
    expect(isLockedLook()).toBe(true);
    expect(cornerShown()).toBe(true);
    await holdUnlock(HOLD_MS, false);
    await waitFor(() => expect(lockButtons()).toHaveLength(1));
    await liftFinger();
    expect(unlockButtons()).toHaveLength(0);
    expect(cornerShown()).toBe(false);
    expect(s.store.getState().locked).toBe(false);
    await tap("Jugador 1", "P1");
    expect(cellState("Jugador 1", "P1")).toBe("starter");
    expect(savedMarks(s.db, s.matchId)).toContain(
      `${s.entryIds[0]}:P1=starter`,
    );
  });

  it("RF-107 E-062: the accessible action of «Desbloquear» unlocks at once, with no hold", async () => {
    await setWindow(PHONE.width, PHONE.height);
    const s = await openPlan(9);
    await pressLock();
    await fireEvent(unlockButton(), "accessibilityAction", {
      nativeEvent: { actionName: "unlock" },
    });
    expect(s.store.getState().locked).toBe(false);
    expect(lockButtons()).toHaveLength(1);
    expect(cornerShown()).toBe(false);
  });

  it("RF-106 RF-107: a double tap of a screen reader (a quick press and release) does not unlock", async () => {
    await setWindow(PHONE.width, PHONE.height);
    const s = await openPlan(9);
    await pressLock();
    await quickPress();
    await advance(5000);
    expect(s.store.getState().locked).toBe(true);
    expect(isLockedLook()).toBe(true);
  });

  it.each(["ios", "android"] as const)(
    "RF-102 RF-110: on %s the journey lock, blocked tap, short hold, full hold and a tap that marks gives the same result",
    async (os) => {
      jest.replaceProperty(Platform, "OS", os);
      await setWindow(PHONE.width, PHONE.height);
      const s = await openPlan(9, P1_WITH_3);
      await lockAndCheck(s);
      await holdUnlock(1000);
      expect(isLockedLook()).toBe(true);
      await holdUnlock(HOLD_MS, false);
      await waitFor(() => expect(lockButtons()).toHaveLength(1));
      await liftFinger();
      await tap("Jugador 1", "P1");
      expect(cellState("Jugador 1", "P1")).toBe("starter");
    },
  );
});

describe("match screen, the buttons in the header", () => {
  it.each([
    ["a 1024 × 768 tablet", 1024, 768],
    ["a 667 × 375 phone in landscape", 667, 375],
  ])(
    "RF-102 RF-112: on %s «Bloquear» is in the native header right after «Deshacer», and «Desbloquear» takes its place when locked",
    async (_name, width, height) => {
      await setWindow(width, height);
      const s = await openPlan(9, P1_WITH_3);
      expect(headerNames()).toEqual([
        "Convocatoria",
        "Editar",
        UNDO,
        LOCK,
        ADD,
      ]);
      await lockAndCheck(s);
      expect(headerNames()).toEqual([
        "Convocatoria",
        "Editar",
        UNDO,
        UNLOCK,
        ADD,
      ]);
      await holdUnlock(HOLD_MS, false);
      await waitFor(() => expect(headerNames()).toContain(LOCK));
      await liftFinger();
      expect(headerNames()).toEqual([
        "Convocatoria",
        "Editar",
        UNDO,
        LOCK,
        ADD,
      ]);
    },
  );

  it("RF-102 RF-110: with an overtime on a 667 × 375 phone «Bloquear» is in the header with the other five buttons", async () => {
    await setWindow(667, 375);
    await openPlan(9, [], { overtimeCount: 1 });
    expect(headerNames()).toEqual([
      "Convocatoria",
      "Editar",
      UNDO,
      LOCK,
      ADD,
      "Quitar prórroga",
    ]);
  });

  it("RF-102 RF-110: with an overtime on a 375 × 667 phone the toolbar holds the four buttons in the same order locked and unlocked", async () => {
    await setWindow(PHONE.width, PHONE.height);
    await openPlan(9, [], { overtimeCount: 1 });
    expect(toolbarNames()).toEqual([UNDO, LOCK, ADD, "Quitar prórroga"]);
    await pressLock();
    expect(toolbarNames()).toEqual([UNDO, UNLOCK, ADD, "Quitar prórroga"]);
  });

  it("RF-102 RF-112: an iPad of 768 × 1024 in portrait has «Bloquear» in the header and no toolbar under the grid", async () => {
    await setWindow(TABLET.height, TABLET.width);
    await openPlan(9);
    expect(headerNames()).toContain(LOCK);
    expect(toolbarNames()).toEqual([]);
  });
});
