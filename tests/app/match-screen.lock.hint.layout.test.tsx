// T016 of spec 002 (RF-104, RF-105, RF-110): the hint on the assembled match screen when something
// else happens around it, with Jest fake timers: the window rotates, the screen unmounts, the grid
// scrolls, and at the four sizes of rule 4 of tasks.md (375 × 667, 667 × 375, 1024 × 768 and
// 768 × 1024, with an overtime) it takes no layout space and is inside the wrapper around the grid,
// so it never covers «Desbloquear». Jest has no layout engine: these tests check the configuration
// (the flattened styles and the shape of the tree); the geometry is checked on a device (T020).
// Contract: the hint is a view with `pointerEvents="none"` and `position: "absolute"` around its
// text; the grid and the hint are the children of one wrapper, which is not the whole screen.
// The press-by-press behaviour is in match-screen.lock.hint.test.tsx.
import { act, fireEvent, screen, within } from "expo-router/testing-library";
import { AccessibilityInfo } from "react-native";

import {
  HORIZONTAL,
  VERTICAL,
  measureHeaderRow,
  scrolls,
} from "../support/match-grid-reading";
import { VIEWPORT, cellSize, measureViewport } from "../support/grid-viewport";
import { UNDO, cellState, openPlan, tap } from "../support/match-screen-grid";
import {
  LOCK,
  UNLOCK,
  advance,
  gridContainerStyle,
  pressLock,
  slotRoot,
  styleOf,
  unlockButton,
} from "../support/match-screen-lock";
import { watchHintTimers } from "../support/hint-timers";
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
const SIZES = [
  [375, 667],
  [667, 375],
  [1024, 768],
  [768, 1024],
] as const;

type Node = ReturnType<typeof screen.getByText>;
const isHost = (node: Node): boolean => typeof node.type === "string";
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

const touchesPassThrough = (node: Node): boolean =>
  (node.props.pointerEvents ?? styleOf(node).pointerEvents) === "none";

/** The view of the hint: the nearest host above its text that lets touches through. */
function hintRoot(): Node | null {
  for (
    let node: Node | null = screen.queryByText(HINT);
    node !== null;
    node = node.parent
  ) {
    if (isHost(node) && touchesPassThrough(node)) return node;
  }
  return null;
}

/** What wraps the grid and the hint: the nearest host above the hint that also holds the grid. */
function gridWrapper(root: Node): Node {
  for (let node: Node | null = root.parent; node !== null; node = node.parent) {
    if (isHost(node) && within(node).queryByTestId(VIEWPORT) !== null) {
      return node;
    }
  }
  throw new Error("The hint is not inside a view that holds the grid");
}

function walk(node: Node, skip: ReadonlyMap<Node, unknown[]>): unknown[] {
  const left = skip.get(node);
  if (left !== undefined) return left;
  const kids = node.children
    .filter((child): child is Node => typeof child !== "string")
    .flatMap((child) => walk(child, skip));
  if (!isHost(node)) return kids;
  if (node.props.testID === VIEWPORT) return ["GRID"];
  return [{ type: node.type, testID: node.props.testID, children: kids }];
}

/** The host tree of the screen with the grid, the lock place and the hint itself left out. */
function shape(): unknown[] {
  const skip = new Map<Node, unknown[]>([
    [slotRoot(unlockButton()), ["LOCK PLACE"]],
  ]);
  const root = hintRoot();
  if (root !== null) skip.set(root, []);
  return walk(screen.container, skip);
}

describe("match screen, locked: the hint around the grid", () => {
  it.each(SIZES)(
    "RF-110 RF-105: at %s × %s with an overtime the hint takes no layout space: the grid container, the shape of the screen, the cell size and the scroll flags are the same with and without it",
    async (width, height) => {
      await setWindow(width, height);
      await openPlan(9, [], { overtimeCount: 1 });
      await measureHeaderRow(44);
      await measureViewport(width, Math.round(height / 2));
      await pressLock();
      const snapshot = () => ({
        container: gridContainerStyle(),
        shape: shape(),
        cell: cellSize(),
        vertical: scrolls(VERTICAL),
        horizontal: scrolls(HORIZONTAL),
      });
      const before = snapshot();
      expect(hintShown()).toBe(false);
      await tap("Jugador 1", "P1");
      expect(hintShown()).toBe(true);
      expect(snapshot()).toEqual(before);
      await advance(3000);
      expect(hintShown()).toBe(false);
      expect(snapshot()).toEqual(before);
    },
  );

  it.each(SIZES)(
    "RF-110 RF-105: at %s × %s the hint floats (absolute, touches pass through) inside the wrapper around the grid, which holds no «Desbloquear», «Bloquear» or «Deshacer» button, so it never covers them",
    async (width, height) => {
      await setWindow(width, height);
      await openPlan(9, [], { overtimeCount: 1 });
      await pressLock();
      await tap("Jugador 1", "P1");
      const root = hintRoot();
      if (root === null)
        throw new Error("The hint has no view that lets touches through");
      expect(styleOf(root).position).toBe("absolute");
      const wrapper = within(gridWrapper(root));
      expect(wrapper.getByTestId(VIEWPORT)).toBeOnTheScreen();
      for (const name of [UNLOCK, LOCK, UNDO]) {
        expect({
          name,
          found: wrapper.queryAllByRole("button", { name }).length,
        }).toEqual({ name, found: 0 });
      }
      expect(unlockButton()).toBeOnTheScreen();
    },
  );
});

describe("match screen, locked: the hint and what happens around it", () => {
  it.each([
    ["a tablet turning from portrait to landscape", 768, 1024, 1024, 768],
    ["a phone turning from portrait to landscape", 375, 667, 667, 375],
  ])(
    "RF-105 RF-110: %s with the hint showing: it is still shown, read aloud once, and gone at its own 3,000 ms",
    async (_name, width, height, newWidth, newHeight) => {
      await setWindow(width, height);
      await openPlan(9);
      await pressLock();
      await tap("Jugador 1", "P1");
      await advance(1000);
      await setWindow(newWidth, newHeight);
      expect(screen.queryAllByText(HINT)).toHaveLength(1);
      expect(announce).toHaveBeenCalledTimes(1);
      await advance(1999);
      expect(hintShown()).toBe(true);
      await advance(1);
      expect(hintShown()).toBe(false);
      expect(announce).toHaveBeenCalledTimes(1);
      expect(cellState("Jugador 1", "P1")).toBe("empty");
    },
  );

  it("RF-105: the screen unmounts with the hint showing: its timer is cleared, 5,000 ms later console.error was not called", async () => {
    const error = jest.spyOn(console, "error").mockImplementation(() => {});
    await setWindow(375, 667);
    await openPlan(9);
    const timers = watchHintTimers();
    await pressLock();
    await tap("Jugador 1", "P1");
    expect(hintShown()).toBe(true);
    expect(timers.pending()).toBe(1);
    await act(async () => screen.unmount());
    expect(timers.pending()).toBe(0);
    await advance(5000);
    expect(error).not.toHaveBeenCalled();
  });

  it("RF-104 RF-105: scrolling the grid while the hint shows still scrolls: the flags of both scroll views are as without the hint, a scroll event neither hides it nor restarts its 3,000 ms nor reads it again", async () => {
    await setWindow(375, 667);
    await openPlan(12, [], { format: 8, overtimeCount: 2 });
    await measureViewport(375, 300);
    await pressLock();
    const flags = () => [scrolls(VERTICAL), scrolls(HORIZONTAL)];
    expect(flags()).toEqual([true, true]);
    await tap("Jugador 1", "P1");
    expect(hintShown()).toBe(true);
    expect(flags()).toEqual([true, true]);
    expect(screen.getByTestId(VERTICAL).props.scrollEnabled).toBe(true);
    expect(screen.getByTestId(HORIZONTAL).props.scrollEnabled).toBe(true);
    await advance(2000);
    for (const id of [VERTICAL, HORIZONTAL]) {
      await fireEvent.scroll(screen.getByTestId(id), {
        nativeEvent: { contentOffset: { x: 40, y: 40 } },
      });
    }
    expect(hintShown()).toBe(true);
    expect(announce).toHaveBeenCalledTimes(1);
    await advance(1000);
    expect(hintShown()).toBe(false);
    expect(flags()).toEqual([true, true]);
  });
});
