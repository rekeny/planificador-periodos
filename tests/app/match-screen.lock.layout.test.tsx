// T014 of spec 002 (RF-102, RF-110, RF-112, E-066, P-13 of review.md): the lock and the tighter header
// in the assembled match screen, at 375 × 667 and 667 × 375 (phone) and 1024 × 768 and 768 × 1024
// (tablet), with an overtime. Jest has no layout engine, so these tests check the configuration (the
// flattened styles); the geometry is checked on a device (T020). In the header every button has side
// padding 8 and the row gap 4; in the toolbar 12 and 8; 44 points of height in both. «Bloquear» and
// «Desbloquear» share one place with one `minWidth`, and locking changes nothing above or below the
// grid. Fake timers; the shared steps are in tests/support/match-screen-lock.ts.
import { screen } from "expo-router/testing-library";

import {
  LOCK_SLOT_MIN_WIDTH,
  LOCK_SLOT_MIN_WIDTH_HEADER,
} from "@/ui/grid/grid-toolbar";
import {
  HORIZONTAL,
  VERTICAL,
  measureHeaderRow,
  scrolls,
} from "../support/match-grid-reading";
import { cellSize, measureViewport } from "../support/grid-viewport";
import {
  ADD,
  REMOVE_OVERTIME,
  UNDO,
  buttonsNamed,
  openPlan,
} from "../support/match-screen-grid";
import {
  LOCK,
  UNLOCK,
  gridContainerStyle,
  headerNames,
  lockButtons,
  pressLock,
  rowOf,
  screenShape,
  slotMinWidth,
  styleOf,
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

const CALL_UP = "Convocatoria";
const EDIT = "Editar";
const SIX = [CALL_UP, EDIT, UNDO, LOCK, ADD, REMOVE_OVERTIME];
const SIZES = [
  [375, 667],
  [667, 375],
  [1024, 768],
  [768, 1024],
] as const;
const HEADER_SIZES = [
  [667, 375],
  [1024, 768],
  [768, 1024],
] as const;
const MIN_HEIGHT = 44;

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(async () => {
  jest.useRealTimers();
  await restoreWindow();
});

/** The side padding of a button as [left, right], whichever way the style writes it. */
function sides(style: Record<string, unknown>): unknown[] {
  const both = style.paddingHorizontal;
  return [style.paddingLeft ?? both, style.paddingRight ?? both];
}

/** The lock place as it is now: «Bloquear» or, when locked, «Desbloquear». */
const place = () => {
  const [button] = [...lockButtons(), ...unlockButtons()];
  if (button === undefined) throw new Error("No lock place");
  return button;
};

const named = (name: string) => {
  const [button] = buttonsNamed(name);
  if (button === undefined) throw new Error(`No button «${name}»`);
  return button;
};

const EXISTING = [CALL_UP, EDIT, UNDO, ADD, REMOVE_OVERTIME];

describe("match screen, the header of a 768 pt iPad in portrait with an overtime", () => {
  it("RF-112 E-066: the header holds the six buttons in order, «Bloquear» right after «Deshacer»", async () => {
    await setWindow(768, 1024);
    await openPlan(9, [], { overtimeCount: 1 });
    expect(headerNames()).toEqual(SIX);
  });

  it("RF-112 E-066: locked, «Desbloquear» is in the same place and the other five are present", async () => {
    await setWindow(768, 1024);
    await openPlan(9, [], { overtimeCount: 1 });
    await pressLock();
    expect(headerNames()).toEqual(SIX.map((n) => (n === LOCK ? UNLOCK : n)));
    for (const name of EXISTING) expect(buttonsNamed(name)).toHaveLength(1);
  });

  it.each(HEADER_SIZES)(
    "RF-112 E-066: in a %s × %s window every header button other than the lock place has side padding 8, one line, a 44 point height and sits in a row with a gap of 4",
    async (width, height) => {
      await setWindow(width, height);
      await openPlan(9, [], { overtimeCount: 1 });
      for (const name of EXISTING) {
        const button = named(name);
        expect({ name, sides: sides(styleOf(button)) }).toEqual({
          name,
          sides: [8, 8],
        });
        expect({
          name,
          lines: screen.getByText(name).props.numberOfLines,
        }).toEqual({ name, lines: 1 });
        expect(styleOf(button).minHeight).toBeGreaterThanOrEqual(MIN_HEIGHT);
        expect({ name, gap: styleOf(rowOf(button)).gap }).toEqual({
          name,
          gap: 4,
        });
      }
    },
  );

  it.each(HEADER_SIZES)(
    "RF-112 E-066: in a %s × %s window «Bloquear» has side padding 8, one line, a 44 point height and sits in a row with a gap of 4",
    async (width, height) => {
      await setWindow(width, height);
      await openPlan(9, [], { overtimeCount: 1 });
      const button = named(LOCK);
      expect(sides(styleOf(button))).toEqual([8, 8]);
      expect(screen.getByText(LOCK).props.numberOfLines).toBe(1);
      expect(styleOf(button).minHeight).toBeGreaterThanOrEqual(MIN_HEIGHT);
      expect(styleOf(rowOf(button)).gap).toBe(4);
    },
  );
});

describe("match screen, the toolbar of a phone in portrait", () => {
  it("RF-112: the toolbar keeps side padding 12 and a gap of 8, wraps, and every button is 44 points high", async () => {
    await setWindow(375, 667);
    await openPlan(9, [], { overtimeCount: 1 });
    for (const name of [UNDO, ADD, REMOVE_OVERTIME]) {
      const button = named(name);
      expect({ name, sides: sides(styleOf(button)) }).toEqual({
        name,
        sides: [12, 12],
      });
      expect(styleOf(button).minHeight).toBeGreaterThanOrEqual(MIN_HEIGHT);
      expect(styleOf(rowOf(button))).toMatchObject({
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
      });
    }
  });

  it("RF-112: «Bloquear» in the toolbar has side padding 12 and a 44 point height, like its neighbours", async () => {
    await setWindow(375, 667);
    await openPlan(9, [], { overtimeCount: 1 });
    const button = named(LOCK);
    expect(sides(styleOf(button))).toEqual([12, 12]);
    expect(styleOf(button).minHeight).toBeGreaterThanOrEqual(MIN_HEIGHT);
    expect(styleOf(rowOf(button))).toMatchObject({ flexWrap: "wrap", gap: 8 });
  });
});

describe("match screen, one width for the lock place (P-13)", () => {
  it.each([
    ["toolbar, 375 × 667 without an overtime", 375, 667, 0, false],
    ["toolbar, 375 × 667 with an overtime", 375, 667, 1, false],
    ["header, 768 × 1024 with an overtime", 768, 1024, 1, true],
  ])(
    "RF-110 RF-112: in the %s the lock place has the same minWidth, its label centred, and the same position, before and after «Bloquear»",
    async (_name, width, height, overtimes, header) => {
      await setWindow(width, height);
      await openPlan(9, [], { overtimeCount: overtimes });
      const names = header ? headerNames : toolbarNames;
      const unlockedNames = names();
      const unlocked = slotMinWidth(place());
      expect(styleOf(screen.getByText(LOCK)).textAlign).toBe("center");
      await pressLock();
      expect(typeof unlocked).toBe("number");
      expect(slotMinWidth(place())).toBe(unlocked);
      expect(unlocked).toBe(
        header ? LOCK_SLOT_MIN_WIDTH_HEADER : LOCK_SLOT_MIN_WIDTH,
      );
      expect(styleOf(screen.getByText(UNLOCK)).textAlign).toBe("center");
      expect(names()).toEqual(
        unlockedNames.map((name) => (name === LOCK ? UNLOCK : name)),
      );
    },
  );

  it("RF-110 RF-112: the header's lock place is wide enough for «Desbloquear» and not wider than the toolbar's", () => {
    expect(LOCK_SLOT_MIN_WIDTH_HEADER).toBeGreaterThanOrEqual(100);
    expect(LOCK_SLOT_MIN_WIDTH_HEADER).toBeLessThanOrEqual(LOCK_SLOT_MIN_WIDTH);
  });

  it.each(SIZES)(
    "RF-110: at %s × %s with an overtime the toolbar or the header keeps the same buttons and the same row configuration locked and unlocked",
    async (width, height) => {
      await setWindow(width, height);
      await openPlan(9, [], { overtimeCount: 1 });
      const configuration = () => {
        const { flexWrap, flexDirection, gap } = styleOf(rowOf(place()));
        return {
          names: [...headerNames(), ...toolbarNames()].map((n) =>
            n === UNLOCK ? LOCK : n,
          ),
          row: { flexWrap, flexDirection, gap },
          minWidth: slotMinWidth(place()),
        };
      };
      const before = configuration();
      await pressLock();
      expect(configuration()).toEqual(before);
    },
  );
});

describe("match screen, locking changes nothing around the grid", () => {
  it.each(SIZES)(
    "RF-110: at %s × %s with an overtime the grid container, the screen's elements and the grid sizes are the same locked and unlocked",
    async (width, height) => {
      await setWindow(width, height);
      await openPlan(9, [], { overtimeCount: 1 });
      await measureHeaderRow(44);
      await measureViewport(width, Math.round(height / 2));
      const snapshot = () => ({
        container: gridContainerStyle(),
        shape: screenShape(),
        cell: cellSize(),
        vertical: scrolls(VERTICAL),
        horizontal: scrolls(HORIZONTAL),
      });
      const before = snapshot();
      await pressLock();
      expect(snapshot()).toEqual(before);
    },
  );
});
