// T011 of spec 002: «Limpiar cuadrícula» in the match details and its confirmation (RF-089, RF-090,
// RF-091, RF-094, E-034, E-035, E-037, E-038, E-042). Real screens through renderRouter, the real
// session store on the in-memory database, the confirmation read as the delete tests do. Assumed
// screen: tests/support/match-details-clear.ts. The undo, the failures and the sequences are in
// match-details.clear.undo.test.tsx and the sizes in match-details.clear.layout.test.tsx.
import { act, screen } from "expo-router/testing-library";

import { LOCKED_TEXT } from "@/ui/theme/grid-colors";
import {
  openDetailsFromGrid,
  pressEdit,
  seedDetails,
} from "../support/match-details";
import {
  deleteButton,
  gridCellState,
  gridHeaders,
  headers,
  hosts,
  pressInDialog,
  rowsOf,
  seedMarks,
} from "../support/match-details-actions";
import {
  CLEAR_CONFIRM,
  CLEAR_DIALOG_TEXTS,
  E034_MARKS,
  OUTLINE_RED,
  allCellsEmpty,
  backToGrid,
  clearButton,
  confirmClear,
  labelColour,
  outlineOf,
  pressClear,
} from "../support/match-details-clear";
import { pressBack, tapOutside } from "../support/choice-dialog-harness";
import { rangeBanner } from "../support/call-up-screen";
import { headerMarks, generalWarningShown } from "../support/warning-reading";
import {
  PHONE,
  cellButtons,
  cellState,
  dialogTexts,
  tap,
} from "../support/match-screen-grid";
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

afterEach(async () => {
  jest.restoreAllMocks();
  await restoreWindow();
});

const dialogOpen = (): boolean => hosts().length > 0;
const ALL_PERIODS_MARKED = {
  P1: "!",
  P2: "!",
  P3: "!",
  P4: "!",
  P5: "!",
};

async function openClearable(
  seed: Parameters<typeof seedDetails>[0] = { players: 10 },
  marks = E034_MARKS,
) {
  const seeded = seedDetails(seed);
  seedMarks(seeded, marks);
  await openDetailsFromGrid(1);
  return seeded;
}

describe("match details, clearing the grid (RF-089, RF-091, E-034)", () => {
  it("RF-089 RF-091 E-034: «Limpiar cuadrícula» sits between «Guardar» and «Borrar partido» in the outline style; its confirmation asks first, and «Limpiar» empties the grid, closes the dialog and stays on the details", async () => {
    const { db } = await openClearable();
    const all = screen.getAllByRole("button");
    const own = all.indexOf(clearButton());
    expect(own).toBeGreaterThan(
      all.indexOf(screen.getByRole("button", { name: "Guardar" })),
    );
    expect(own).toBeLessThan(all.indexOf(deleteButton()));
    expect(clearButton()).toBeEnabled();
    expect(outlineOf(clearButton())).toEqual(outlineOf(deleteButton()));
    expect(labelColour(clearButton())).toBe(OUTLINE_RED);
    await pressClear();
    expect(dialogTexts()).toEqual(CLEAR_DIALOG_TEXTS);
    expect(savedMarks(db, 1)).toHaveLength(E034_MARKS.length);
    await confirmClear();
    expect(dialogOpen()).toBe(false);
    expect(screen).toHavePathname("/matches/1/edit");
    expect(screen.getByLabelText("Local")).toBeTruthy();
    expect(clearButton()).toBeDisabled();
    expect(savedMarks(db, 1)).toEqual([]);
    await backToGrid();
    expect(cellButtons()).toHaveLength(60);
    expect(allCellsEmpty()).toBe(true);
    expect(screen.getAllByText("J 0 · D 6")).toHaveLength(10);
    expect(headerMarks()).toEqual(ALL_PERIODS_MARKED);
  });
});

describe("match details, the button with no mark (RF-094, E-042)", () => {
  it("RF-094 E-042: with no mark the button is inactive and greyed, and a press opens nothing", async () => {
    const { db } = seedDetails();
    await openDetailsFromGrid(1);
    expect(clearButton()).toBeDisabled();
    expect(labelColour(clearButton())).toBe(LOCKED_TEXT);
    await pressClear();
    expect(dialogOpen()).toBe(false);
    expect(rowsOf(db, 1)).toEqual({ entries: 9, marks: 0 });
    expect(screen).toHavePathname("/matches/1/edit");
  });

  it("RF-094 RF-089: right after a clear the button is inactive without leaving the screen, and after a mark and «Editar» again it is active", async () => {
    await setWindow(PHONE.width, PHONE.height);
    const seeded = seedDetails();
    seedMarks(seeded, [[0, "P", 1, "starter"]]);
    await openDetailsFromGrid(1);
    expect(clearButton()).toBeEnabled();
    await pressClear();
    await confirmClear();
    expect(clearButton()).toBeDisabled();
    expect(screen).toHavePathname("/matches/1/edit");
    await backToGrid();
    await tap("Jugador 3", "P2");
    await pressEdit();
    expect(clearButton()).toBeEnabled();
  });
});

describe("match details, odd grids (RF-089, RF-091, E-035, E-037)", () => {
  it("RF-089 E-035: with marks only in an overtime the button is active, and after the clear the overtime column is still there, empty", async () => {
    const { db } = await openClearable({ overtimeCount: 1 }, [
      [0, "OT", 1, "starter"],
      [1, "OT", 1, "sub"],
    ]);
    expect(clearButton()).toBeEnabled();
    await pressClear();
    await confirmClear();
    expect(savedMarks(db, 1)).toEqual([]);
    expect(gridHeaders()).toEqual(headers(6, 1));
    expect(gridCellState("Jugador 1", "PR1")).toBe("empty");
    expect(gridCellState("Jugador 2", "PR1")).toBe("empty");
  });

  it("RF-091 E-037: with 13 players and marks, after the clear the call-up range banner and the rule-impossible banner are on the grid", async () => {
    await openClearable({ players: 13 }, [
      [0, "P", 1, "starter"],
      [1, "P", 1, "starter"],
    ]);
    await pressClear();
    await confirmClear();
    await backToGrid();
    expect(screen.getByText(rangeBanner(6, 13))).toBeTruthy();
    expect(generalWarningShown()).toBe(true);
    expect(headerMarks()).toEqual(ALL_PERIODS_MARKED);
    expect(cellState("Jugador 1", "P1")).toBe("empty");
  });
});

// What closes a dialog without pressing a button: neither does it (RF-090, D57).
const CLOSING_WAYS = [
  ["a tap outside it", tapOutside],
  ["Android Back", async () => act(async () => pressBack())],
] as const;

describe("match details, the confirmation closes only with its buttons (RF-090, E-038)", () => {
  it("RF-090 E-038: «Cancelar» closes it and changes nothing: every mark stays, the screen stays and the button asks again", async () => {
    const { db } = await openClearable();
    const before = savedMarks(db, 1);
    await pressClear();
    await pressInDialog("Cancelar");
    expect(dialogOpen()).toBe(false);
    expect(savedMarks(db, 1)).toEqual(before);
    expect(screen).toHavePathname("/matches/1/edit");
    expect(clearButton()).toBeEnabled();
    await pressClear();
    expect(dialogTexts()).toEqual(CLEAR_DIALOG_TEXTS);
  });

  it.each(CLOSING_WAYS)(
    "RF-090 E-038: %s leaves the confirmation open and clears nothing, and «Limpiar» still clears after",
    async (_way, close) => {
      const { db } = await openClearable();
      const before = savedMarks(db, 1);
      await pressClear();
      await close();
      expect(dialogTexts()).toEqual(CLEAR_DIALOG_TEXTS);
      expect(savedMarks(db, 1)).toEqual(before);
      expect(screen).toHavePathname("/matches/1/edit");
      await pressInDialog(CLEAR_CONFIRM);
      expect(savedMarks(db, 1)).toEqual([]);
    },
  );
});

describe("match details, the clear leaves the match as it was (RF-089, RF-090, E-038)", () => {
  it("RF-090 E-038: after «Cancelar» the grid under the details keeps every mark", async () => {
    await openClearable();
    await pressClear();
    await pressInDialog("Cancelar");
    expect(gridCellState("Jugador 1", "P1")).toBe("starter");
    expect(gridCellState("Jugador 5", "P6")).toBe("sub");
  });
});
