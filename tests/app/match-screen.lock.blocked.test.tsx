// T015 of spec 002 (RF-103, RF-110, E-052, E-053, E-054, E-061): the controls and the cells of the
// assembled match screen while it is locked, with Jest fake timers. «Deshacer», «Añadir prórroga»,
// «Quitar prórroga», «Convocatoria» and «Editar» stay visible, in `LOCKED_TEXT` and with
// no native disabled state (F-M-03: on Android a disabled view is never a touch target, so the press
// would not arrive), and every one stays pressable whatever its normal state (P-05): a
// press changes nothing and reaches only `onLockedPress`, which the hint of T016 will use. A tap or a
// long press on any cell does the same. To see which handler a press reaches, the hook of the lock is
// wrapped so that its `onLockedPress` is one spy (`mockLockedPress`); the rest of the hook is real.
// The hint itself is T016 and leaving the match T017. Scrolling and reading are in
// match-screen.lock.scroll.test.tsx. The shared steps are in tests/support/match-screen-lock.ts.
import { fireEvent, screen, within } from "expo-router/testing-library";

import { longPress } from "../support/cell-long-press";
import {
  fillColumn,
  savedMarks,
  savedOvertimes,
} from "../support/match-session-marks";
import { STARTER_OPTION } from "../support/match-screen-menu";
import {
  ADD,
  PHONE,
  REMOVE_OVERTIME,
  TABLET,
  UNDO,
  buttonsNamed,
  cellState,
  columnTitles,
  dialogOpen,
  openPlan,
  pressButton,
  tap,
} from "../support/match-screen-grid";
import {
  LOCKED_CORNER,
  UNLOCK,
  isLockedLook,
  pressLock,
  styleOf,
  unlockButton,
} from "../support/match-screen-lock";
import { nativeDisabled } from "../support/native-disabled";
import { restoreWindow, setWindow } from "../support/window-size";
import { LOCKED_TEXT } from "@/ui/theme/grid-colors";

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
const mockLockedPress = jest.fn();
jest.mock("@/ui/grid/use-match-lock", () => {
  const actual = jest.requireActual<typeof import("@/ui/grid/use-match-lock")>(
    "@/ui/grid/use-match-lock",
  );
  return {
    ...actual,
    useMatchLock: (store: Parameters<typeof actual.useMatchLock>[0]) => ({
      ...actual.useMatchLock(store),
      onLockedPress: mockLockedPress,
    }),
  };
});

const CALL_UP = "Convocatoria";
const EDIT = "Editar";
const FIVE = [UNDO, ADD, REMOVE_OVERTIME, CALL_UP, EDIT];

beforeEach(() => {
  jest.useFakeTimers();
  mockLockedPress.mockClear();
});
afterEach(async () => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  await restoreWindow();
});

type Session = Awaited<ReturnType<typeof openPlan>>;

/** The first button with that name; the test fails if there is none. */
function buttonNamed(name: string) {
  const [button] = buttonsNamed(name);
  if (button === undefined) throw new Error(`No button «${name}»`);
  return button;
}

/** The colour of the text a button shows. */
function colorOf(name: string): unknown {
  const [text] = within(buttonNamed(name)).getAllByText(/./);
  return text === undefined ? undefined : styleOf(text).color;
}

/** Whether a finger reaches the button: what a Pressable that is not disabled answers. */
const pressable = (name: string): boolean =>
  buttonNamed(name).props.onStartShouldSetResponder?.() === true;

function greyedAndPressable(name: string): void {
  expect(buttonNamed(name)).toBeEnabled();
  expect(nativeDisabled(buttonNamed(name))).toBe(false);
  expect(colorOf(name)).toBe(LOCKED_TEXT);
  expect(pressable(name)).toBe(true);
}

/** What a press on a blocked control must leave as it was. */
function snapshot(s: Session) {
  return {
    marks: savedMarks(s.db, s.matchId),
    overtimes: savedOvertimes(s.db, s.matchId),
    history: s.store.getState().history.length,
    columns: columnTitles(),
  };
}

function expectNothingChanged(s: Session, before: ReturnType<typeof snapshot>) {
  expect(snapshot(s)).toEqual(before);
  expect(s.store.getState().pending).toBeNull();
  expect(s.store.getState().locked).toBe(true);
  expect(dialogOpen()).toBe(false);
  expect(screen).toHavePathname(`/matches/${s.matchId}`);
}

describe("match screen, locked: the cells", () => {
  it("RF-103 E-052: P1 with 3 X, locked: a tap on Jugador 1's empty P1 leaves it empty and P1 at 3 X, the database and the history as they were, and reaches only onLockedPress; the cells carry no disabled state", async () => {
    const s = await openPlan(9, fillColumn("P1", [1, 2, 3]));
    const before = snapshot(s);
    expect(buttonNamed("Jugador 1, P1: casilla vacía")).toBeEnabled();
    await pressLock();
    await tap("Jugador 1", "P1");
    expect(cellState("Jugador 1", "P1")).toBe("empty");
    expect(mockLockedPress).toHaveBeenCalledTimes(1);
    expect(snapshot(s)).toEqual(before);
    expect(
      screen.getByRole("button", { name: /^Jugador 1, P1: / }),
    ).toBeEnabled();
    expect(
      screen.getByRole("button", { name: /^Jugador 2, P1: / }),
    ).toBeEnabled();
  });

  it("RF-103 E-053: a long press on Jugador 1's X in P2 opens no menu and leaves the X; one on an empty cell changes nothing; each reaches only onLockedPress", async () => {
    const s = await openPlan(9, [[0, "P2", "starter"]]);
    const before = snapshot(s);
    await pressLock();
    await longPress(s.entryIds[0] ?? 0, "P2");
    expect(mockLockedPress).toHaveBeenCalledTimes(1);
    expect(s.store.getState().pending).toBeNull();
    expect(screen.queryByText(STARTER_OPTION)).toBeNull();
    expect(cellState("Jugador 1", "P2")).toBe("starter");
    await longPress(s.entryIds[1] ?? 0, "P2");
    expect(mockLockedPress).toHaveBeenCalledTimes(2);
    expect(cellState("Jugador 2", "P2")).toBe("empty");
    expectNothingChanged(s, before);
  });

  it("RF-106: a long press anywhere else never unlocks: a cell, the corner, a greyed button and the grid held for 5,000 ms of fake time leave it locked, with «Desbloquear» still shown", async () => {
    const s = await openPlan(9, [[0, "P2", "starter"]]);
    await pressLock();
    const holdOn = async (node: ReturnType<typeof screen.getByText>) => {
      await fireEvent(node, "pressIn");
      await fireEvent(node, "longPress");
      jest.advanceTimersByTime(5000);
      await fireEvent(node, "pressOut");
    };
    await holdOn(screen.getByRole("button", { name: /^Jugador 1, P2: / }));
    await holdOn(screen.getByText(LOCKED_CORNER));
    await holdOn(buttonNamed(UNDO));
    await holdOn(screen.getByTestId("grid-viewport"));
    await longPress(s.entryIds[0] ?? 0, "P2");
    jest.advanceTimersByTime(5000);
    expect(s.store.getState().locked).toBe(true);
    expect(isLockedLook()).toBe(true);
    expect(unlockButton()).toBeOnTheScreen();
  });
});

describe("match screen, locked: the buttons", () => {
  it("RF-103 (P-05): with no history, «Deshacer» is pressable while locked and reaches onLockedPress; unlocked with no history it is disabled as before and a press does nothing", async () => {
    const s = await openPlan(9);
    expect(buttonNamed(UNDO)).toBeDisabled();
    expect(pressable(UNDO)).toBe(false);
    await pressButton(UNDO);
    expect(mockLockedPress).not.toHaveBeenCalled();
    await pressLock();
    greyedAndPressable(UNDO);
    await pressButton(UNDO);
    expect(mockLockedPress).toHaveBeenCalledTimes(1);
    expect(s.store.getState().history).toHaveLength(0);
  });

  it("RF-103: with no overtime «Quitar prórroga» is not drawn, locked or not, and «Añadir prórroga» is greyed and pressable while locked: a press adds nothing", async () => {
    const s = await openPlan(9);
    expect(buttonsNamed(REMOVE_OVERTIME)).toHaveLength(0);
    await pressLock();
    expect(buttonsNamed(REMOVE_OVERTIME)).toHaveLength(0);
    greyedAndPressable(ADD);
    await pressButton(ADD);
    expect(mockLockedPress).toHaveBeenCalledTimes(1);
    expect(columnTitles()).not.toContain("PR1");
    expect(savedOvertimes(s.db, s.matchId)).toBe(0);
  });

  it.each([
    ["a tablet, the buttons in the native header", TABLET],
    ["a phone in portrait, the toolbar and the body", PHONE],
  ])(
    "RF-103 E-054: on %s, with an overtime that has marks and a history, each of «Deshacer», «Añadir prórroga», «Quitar prórroga», «Convocatoria» and «Editar» is greyed and pressable, and a press changes nothing, opens nothing and reaches only onLockedPress",
    async (_name, size) => {
      await setWindow(size.width, size.height);
      const s = await openPlan(
        9,
        [
          [0, "OT1", "starter"],
          [1, "P3", "starter"],
        ],
        { overtimeCount: 1 },
      );
      await tap("Jugador 3", "P1");
      const before = snapshot(s);
      expect(before.history).toBe(1);
      await pressLock();
      let presses = 0;
      for (const name of FIVE) {
        greyedAndPressable(name);
        await pressButton(name);
        presses += 1;
        expect(mockLockedPress).toHaveBeenCalledTimes(presses);
        expectNothingChanged(s, before);
      }
    },
  );

  it("RF-103 E-054: a press on greyed «Quitar prórroga» with marks in the overtime opens no confirmation and removes nothing", async () => {
    const s = await openPlan(9, [[0, "OT1", "starter"]], { overtimeCount: 1 });
    const before = snapshot(s);
    expect(before.marks).toHaveLength(1);
    await pressLock();
    await pressButton(REMOVE_OVERTIME);
    expect(columnTitles()).toContain("PR1");
    expectNothingChanged(s, before);
  });

  it.each([
    ["a tablet", TABLET],
    ["a phone in portrait", PHONE],
  ])(
    "RF-103 RF-106: on %s «Desbloquear» is never greyed: enabled, pressable, not in LOCKED_TEXT, and a quick press neither unlocks nor reaches onLockedPress",
    async (_name, size) => {
      await setWindow(size.width, size.height);
      const s = await openPlan(9);
      await pressLock();
      const unlock = buttonNamed(UNLOCK);
      expect(unlock).toBeEnabled();
      expect(pressable(UNLOCK)).toBe(true);
      expect(colorOf(UNLOCK)).not.toBe(LOCKED_TEXT);
      await fireEvent(unlock, "pressIn");
      await fireEvent(unlock, "pressOut");
      await fireEvent.press(unlock);
      expect(s.store.getState().locked).toBe(true);
      expect(mockLockedPress).not.toHaveBeenCalled();
    },
  );
});
