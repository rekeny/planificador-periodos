// F-M-03 of spec 002 (RF-103, RF-105): on Android a view with `accessibilityState.disabled`,
// `aria-disabled` or a `disabled` prop is `setEnabled(false)` and is never a touch target, so a tap on
// a blocked control or cell of the locked screen never reaches `onLockedPress` and the hint never
// shows. While locked, every button of the assembled match screen (cells, «Deshacer» with no history,
// «Añadir prórroga», «Quitar prórroga», «Convocatoria», «Editar») stays greyed by colour but carries
// none of the three; unlocked, «Deshacer» with no history is disabled as in spec 001.
import { screen, within } from "expo-router/testing-library";

import {
  ADD,
  PHONE,
  REMOVE_OVERTIME,
  TABLET,
  UNDO,
  buttonsNamed,
  cellButtons,
  openPlan,
} from "../support/match-screen-grid";
import {
  HOLD_MS,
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

const FIVE = [UNDO, ADD, REMOVE_OVERTIME, "Convocatoria", "Editar"];

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(async () => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  await restoreWindow();
});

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

describe("match screen, locked: no native disabled state (F-M-03)", () => {
  it.each([
    ["a tablet, the buttons in the native header", TABLET],
    ["a phone in portrait, the toolbar and the body", PHONE],
  ])(
    "F-M-03 RF-103 RF-105: on %s, with no history and an overtime, locked: no button of the screen, cell or control, has accessibilityState.disabled, aria-disabled or a disabled prop, while the five blocked controls stay greyed; unlocked, «Deshacer» is disabled again",
    async (_name, size) => {
      await setWindow(size.width, size.height);
      await openPlan(9, [[0, "OT1", "starter"]], { overtimeCount: 1 });
      expect(nativeDisabled(buttonNamed(UNDO))).toBe(true);
      await pressLock();
      const all = screen.getAllByRole("button");
      expect(cellButtons().length).toBeGreaterThan(9);
      expect(all.length).toBeGreaterThan(cellButtons().length + FIVE.length);
      for (const node of all) {
        expect(node.props.accessibilityState?.disabled).not.toBe(true);
        expect(node.props["aria-disabled"]).not.toBe(true);
        expect(nativeDisabled(node)).toBe(false);
      }
      for (const name of FIVE) expect(colorOf(name)).toBe(LOCKED_TEXT);
      await holdUnlock(HOLD_MS);
      expect(nativeDisabled(buttonNamed(UNDO))).toBe(true);
    },
  );

  it("F-M-03 RF-103 RF-105: a tap on a cell reaches a node that is a touch target: the cell is not disabled for the platform, empty or marked", async () => {
    await openPlan(9, [[0, "P2", "starter"]]);
    await pressLock();
    for (const name of [/^Jugador 1, P1: /, /^Jugador 1, P2: /]) {
      const cell = screen.getByRole("button", { name });
      expect(nativeDisabled(cell)).toBe(false);
      expect(cell.props.onStartShouldSetResponder?.()).toBe(true);
    }
  });
});
