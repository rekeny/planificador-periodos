// T015 of spec 002 (RF-103, RF-110, E-061): the sequences and the interruptions of the blocked
// controls on the assembled match screen, with Jest fake timers: lock, press, unlock and use the
// screen as usual; and the window turning while locked. As in match-screen.lock.blocked.test.tsx,
// the hook of the lock is wrapped so that its `onLockedPress` is one spy (`mockLockedPress`).
import { screen, waitFor, within } from "expo-router/testing-library";

import { pressCancel } from "../support/choice-dialog-harness";
import { longPress } from "../support/cell-long-press";
import { savedMarks, savedOvertimes } from "../support/match-session-marks";
import { STARTER_OPTION } from "../support/match-screen-menu";
import { dialog } from "../support/match-screen-questions";
import {
  ADD,
  REMOVE_OVERTIME,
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
  HOLD_MS,
  UNLOCK,
  headerNames,
  holdUnlock,
  pressLock,
  styleOf,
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

describe("match screen, locked: sequences and interruptions", () => {
  it("RF-102 RF-103: locked, then unlocked: a tap marks, a long press on an X opens the menu, «Deshacer» is disabled again with no history, «Añadir prórroga» works and nothing of the lock is left behind", async () => {
    const s = await openPlan(9);
    await pressLock();
    await pressButton(ADD);
    expect(mockLockedPress).toHaveBeenCalledTimes(1);
    await holdUnlock(HOLD_MS);
    expect(s.store.getState().locked).toBe(false);
    mockLockedPress.mockClear();
    await tap("Jugador 1", "P1");
    expect(cellState("Jugador 1", "P1")).toBe("starter");
    expect(
      screen.getByRole("button", { name: /^Jugador 1, P1: / }),
    ).toBeEnabled();
    await longPress(s.entryIds[0] ?? 0, "P1");
    expect(dialog().getByText(STARTER_OPTION)).toBeOnTheScreen();
    await pressCancel();
    await pressButton(UNDO);
    expect(cellState("Jugador 1", "P1")).toBe("empty");
    expect(buttonNamed(UNDO)).toBeDisabled();
    expect(pressable(UNDO)).toBe(false);
    expect(buttonNamed(ADD)).toBeEnabled();
    expect(colorOf(ADD)).not.toBe(LOCKED_TEXT);
    await pressButton(ADD);
    expect(columnTitles()).toContain("PR1");
    expect(mockLockedPress).not.toHaveBeenCalled();
  });

  it.each([
    ["768 × 1024 to 1024 × 768", [768, 1024], [1024, 768]],
    ["375 × 667 to 667 × 375", [375, 667], [667, 375]],
  ] as const)(
    "RF-110 E-061: locked at %s the window turns: still locked, the buttons (now in the header, or still there) greyed and pressable, a tap on a cell changes nothing and reaches onLockedPress",
    async (_name, from, to) => {
      await setWindow(from[0], from[1]);
      const s = await openPlan(9, [[0, "OT1", "starter"]], {
        overtimeCount: 1,
      });
      const before = snapshot(s);
      await pressLock();
      await setWindow(to[0], to[1]);
      await waitFor(() => expect(headerNames()).toContain(UNLOCK));
      for (const name of FIVE) greyedAndPressable(name);
      expect(headerNames()).toEqual(expect.arrayContaining(FIVE));
      await tap("Jugador 2", "P1");
      expect(mockLockedPress).toHaveBeenCalledTimes(1);
      await pressButton(CALL_UP);
      expect(mockLockedPress).toHaveBeenCalledTimes(2);
      expectNothingChanged(s, before);
    },
  );
});
