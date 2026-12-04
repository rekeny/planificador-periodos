// T015 of spec 002 (RF-103, RF-104, E-057): scrolling and reading still work while the match screen
// is locked, on the assembled screen with Jest fake timers. 8 periods and 2 overtimes at 375 × 667,
// with a warning legend: the vertical and horizontal scroll flags of the grid and the flag of the
// warning strip are the same locked and unlocked, every text (marks, counters, warnings, legend) is
// the same, the cells' accessible labels are the same (no disabled state is added, F-M-03), and a
// scroll event on any of the three scroll views never reaches `onLockedPress`. As in
// match-screen.lock.blocked.test.tsx, the hook of the lock is wrapped so that its `onLockedPress` is
// one spy (`mockLockedPress`). The hint is T016.
import { fireEvent, screen } from "expo-router/testing-library";

import { reportHeight } from "../support/match-screen-warnings";
import { measureViewport } from "../support/grid-viewport";
import { cellButtons, openPlan } from "../support/match-screen-grid";
import {
  LOCKED_CORNER,
  LOCK,
  UNLOCK,
  isLockedLook,
  pressLock,
} from "../support/match-screen-lock";
import { LEGEND, legendTexts } from "../support/warning-reading";
import { STRIP_SCROLL } from "../support/warning-strip";
import { nativeDisabled } from "../support/native-disabled";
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

const VERTICAL = "grid-vertical-scroll";
const HORIZONTAL = "grid-horizontal-scroll";
// Three players with X in P1 leave P1 to P6 incomplete: the legend explains it.
const SEEDS = [
  [0, "P1", "starter"],
  [1, "P1", "starter"],
  [2, "P1", "sub"],
  [0, "OT1", "starter"],
] as const;

beforeEach(() => {
  jest.useFakeTimers();
  mockLockedPress.mockClear();
});
afterEach(async () => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  await restoreWindow();
});

/** The flags that tell whether each scroll view lets the user scroll: explicit booleans. */
function scrollFlags() {
  return [VERTICAL, HORIZONTAL, STRIP_SCROLL].map(
    (id) => screen.getByTestId(id).props.scrollEnabled as unknown,
  );
}

/** Every text on the screen but the ones that belong to the lock itself. */
function readTexts(): string[] {
  const ownToLock = new Set([LOCK, UNLOCK, LOCKED_CORNER]);
  return screen
    .queryAllByText(/./)
    .map((node) => JSON.stringify(node.props.children))
    .filter((text) => !ownToLock.has(JSON.parse(text) as string));
}

const cellLabels = (): string[] =>
  cellButtons().map((cell) => String(cell.props.accessibilityLabel));

/** 8 periods, 2 overtimes, 12 players at 375 × 667; the grid and the legend report sizes that scroll (more than the 220 points the strip allows a phone). */
async function openBusyScreen() {
  await setWindow(375, 667);
  const s = await openPlan(12, SEEDS, { format: 8, overtimeCount: 2 });
  await measureViewport(375, 300);
  await reportHeight(LEGEND, 300);
  expect(legendTexts().length).toBeGreaterThan(0);
  return s;
}

describe("match screen, locked: scrolling and reading", () => {
  it("RF-104 E-057: the grid's two scroll flags and the warning strip's flag are the same locked and unlocked, and all three are on here", async () => {
    await openBusyScreen();
    const unlocked = scrollFlags();
    expect(unlocked).toEqual([true, true, true]);
    await pressLock();
    expect(isLockedLook()).toBe(true);
    expect(scrollFlags()).toEqual(unlocked);
  });

  it("RF-104 E-057: every text of the screen (marks, counters, warnings, legend) and every cell label is the same after locking, and no cell gets a disabled state", async () => {
    await openBusyScreen();
    const texts = readTexts();
    const labels = cellLabels();
    expect(texts.length).toBeGreaterThan(40);
    for (const cell of cellButtons()) expect(cell).toBeEnabled();
    await pressLock();
    expect(readTexts()).toEqual(texts);
    expect(cellLabels()).toEqual(labels);
    expect(cellButtons().length).toBe(labels.length);
    for (const cell of cellButtons()) {
      expect(cell).toBeEnabled();
      expect(cell.props.accessibilityState?.disabled).not.toBe(true);
      expect(nativeDisabled(cell)).toBe(false);
    }
  });

  it.each([VERTICAL, HORIZONTAL, STRIP_SCROLL])(
    "RF-104 E-057: a scroll event on %s while locked does not reach onLockedPress and leaves the screen locked",
    async (id) => {
      await openBusyScreen();
      await pressLock();
      for (const x of [0, 40, 120]) {
        await fireEvent.scroll(screen.getByTestId(id), {
          nativeEvent: {
            contentOffset: { x, y: x },
            contentSize: { width: 800, height: 900 },
            layoutMeasurement: { width: 275, height: 300 },
          },
        });
      }
      expect(mockLockedPress).not.toHaveBeenCalled();
      expect(isLockedLook()).toBe(true);
    },
  );

  it("RF-104: the scroll flags after unlocking are still the same as before the lock", async () => {
    await openBusyScreen();
    const before = scrollFlags();
    await pressLock();
    await fireEvent(
      screen.getByRole("button", { name: UNLOCK }),
      "accessibilityAction",
      {
        nativeEvent: { actionName: "unlock" },
      },
    );
    expect(screen.queryByText(LOCKED_CORNER)).toBeNull();
    expect(scrollFlags()).toEqual(before);
  });
});
