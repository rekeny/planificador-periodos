// T011 of spec 002: what the clear does over time and when it fails (RF-089, RF-092, RF-093, E-039,
// E-041, E-065). Same doubles and assumed screens as match-details.clear.test.tsx.
import { act, fireEvent, screen } from "expo-router/testing-library";

import {
  SAVE_FAILED,
  openDetailsFromGrid,
  pressEdit,
  pressHandlerOf,
  savedMatch,
  seedDetails,
  shown,
} from "../support/match-details";
import type { MarkSeed } from "../support/match-details-actions";
import {
  FORMAT_CONFIRM,
  dialog,
  gridUndo,
  hosts,
  pickFormat,
  pressInDialog,
  rowsOf,
  seedMarks,
} from "../support/match-details-actions";
import {
  CLEAR_CONFIRM,
  THREE_X_IN_P1,
  allCellsEmpty,
  backToGrid,
  clearButton,
  clearLabelAndErrors,
  confirmClear,
  pressClear,
} from "../support/match-details-clear";
import {
  PHONE,
  UNDO,
  cellState,
  columnTitles,
  pressButton,
  tap,
} from "../support/match-screen-grid";
import { openMatchScreen } from "../support/call-up-screen";
import {
  allowMarkWrites,
  failMarkWrites,
  savedMarks,
} from "../support/match-session-marks";
import { homeField, typeIn } from "../support/new-match-form";
import { pressSaveMatch, waitForPathname } from "../support/new-match-save";
import { breakReads } from "../support/match-session-fixtures";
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

describe("match details, Undo after a clear (RF-093, E-041)", () => {
  it("RF-093 E-041: tap two cells, «Editar», clear, back: «Deshacer» once brings both marks back and again removes the last one", async () => {
    await setWindow(PHONE.width, PHONE.height);
    const { db, matchId } = seedDetails();
    await openMatchScreen(matchId);
    await tap("Jugador 1", "P1");
    await tap("Jugador 2", "P6");
    await pressEdit();
    await screen.findByLabelText("Local");
    await pressClear();
    await confirmClear();
    await backToGrid();
    expect(allCellsEmpty()).toBe(true);
    expect(savedMarks(db, 1)).toEqual([]);
    await pressButton(UNDO);
    expect(cellState("Jugador 1", "P1")).toBe("starter");
    expect(cellState("Jugador 2", "P6")).toBe("starter");
    expect(savedMarks(db, 1)).toHaveLength(2);
    await pressButton(UNDO);
    expect(cellState("Jugador 1", "P1")).toBe("starter");
    expect(cellState("Jugador 2", "P6")).toBe("empty");
    expect(savedMarks(db, 1)).toHaveLength(1);
  });
});

describe("match details, the clear with other changes in the same visit (RF-089, RF-082)", () => {
  it("RF-089: the format change (with its confirmation) and the clear in one visit are both applied, and after a new mark «Editar» offers the clear again", async () => {
    await setWindow(PHONE.width, PHONE.height);
    const seeded = seedDetails({ format: 6 });
    seedMarks(seeded, [
      [0, "P", 1, "starter"],
      [1, "P", 6, "sub"],
    ]);
    await openDetailsFromGrid(1);
    await pickFormat(4);
    await pressInDialog(FORMAT_CONFIRM);
    expect(clearButton()).toBeEnabled();
    await pressClear();
    await confirmClear();
    expect(savedMatch(seeded.db, 1)).toMatchObject({ format: 4 });
    expect(savedMarks(seeded.db, 1)).toEqual([]);
    await backToGrid();
    expect(columnTitles()).toEqual(["P1", "P2", "P3", "P4"]);
    expect(allCellsEmpty()).toBe(true);
    await tap("Jugador 1", "P1");
    await pressEdit();
    await screen.findByLabelText("Local");
    expect(clearButton()).toBeEnabled();
    await pressClear();
    await confirmClear();
    expect(savedMarks(seeded.db, 1)).toEqual([]);
    expect(clearButton()).toBeDisabled();
  });
});

describe("match details, text typed and not saved (RF-089, RF-082, D79)", () => {
  async function typeAndClear() {
    const seeded = seedDetails();
    seedMarks(seeded, THREE_X_IN_P1);
    await openDetailsFromGrid(1);
    await typeIn(homeField(), "Sin guardar");
    await pressClear();
    await confirmClear();
    expect(shown().home).toBe("Sin guardar");
    return seeded;
  }

  it("RF-089 RF-082: typed text is kept by the clear, and leaving without «Guardar» saves the old name and an empty grid", async () => {
    const { db } = await typeAndClear();
    expect(savedMatch(db, 1)).toMatchObject({ homeName: "Águilas" });
    await backToGrid();
    expect(savedMatch(db, 1)).toMatchObject({ homeName: "Águilas" });
    expect(savedMarks(db, 1)).toEqual([]);
    expect(allCellsEmpty()).toBe(true);
  });

  it("RF-089 RF-082: typed text is kept by the clear, and «Guardar» saves the new name with the empty grid", async () => {
    const { db } = await typeAndClear();
    await pressSaveMatch();
    await waitForPathname("/matches/1");
    expect(savedMatch(db, 1)).toMatchObject({ homeName: "Sin guardar" });
    expect(savedMarks(db, 1)).toEqual([]);
    expect(allCellsEmpty()).toBe(true);
  });
});

describe("match details, two quick presses (RF-089)", () => {
  it("RF-089: two quick presses on «Limpiar» make one clear, one undo entry and no dialog left", async () => {
    const seeded = seedDetails();
    seedMarks(seeded, THREE_X_IN_P1);
    const { db, store } = seeded;
    const clear = jest.spyOn(store.getState(), "clearGrid");
    await openDetailsFromGrid(1);
    await pressClear();
    const confirm = pressHandlerOf(
      dialog().getByRole("button", { name: CLEAR_CONFIRM }),
    );
    await act(async () => {
      confirm();
      confirm();
    });
    expect(clear).toHaveBeenCalledTimes(1);
    expect(store.getState().history).toHaveLength(1);
    expect(hosts()).toHaveLength(0);
    expect(savedMarks(db, 1)).toEqual([]);
  });
});

describe("match details, the clear fails (RF-092, E-039)", () => {
  it("RF-092 E-039: a failing write closes the dialog, shows «No se ha podido guardar el cambio…» under the button, keeps the three X and leaves nothing to undo; a second try that works hides the message", async () => {
    const seeded = seedDetails();
    seedMarks(seeded, THREE_X_IN_P1);
    const { db } = seeded;
    await openDetailsFromGrid(1);
    failMarkWrites(db, "DELETE");
    await pressClear();
    await confirmClear();
    expect(hosts()).toHaveLength(0);
    expect(screen.getByRole("alert")).toHaveTextContent(SAVE_FAILED);
    expect(clearLabelAndErrors(SAVE_FAILED)).toEqual([
      "Limpiar cuadrícula",
      SAVE_FAILED,
    ]);
    expect(screen).toHavePathname("/matches/1/edit");
    expect(savedMarks(db, 1)).toHaveLength(3);
    expect(clearButton()).toBeEnabled();
    expect(gridUndo()).toBeDisabled();
    allowMarkWrites(db, "DELETE");
    await pressClear();
    await confirmClear();
    expect(screen.queryByText(SAVE_FAILED)).toBeNull();
    expect(savedMarks(db, 1)).toEqual([]);
  });

  it("RF-092: when the read of the players before the write fails, nothing is written, the three X stay and the same message shows", async () => {
    const seeded = seedDetails();
    seedMarks(seeded, THREE_X_IN_P1);
    const { db } = seeded;
    await openDetailsFromGrid(1);
    breakReads(db, "players");
    await pressClear();
    await confirmClear();
    expect(hosts()).toHaveLength(0);
    expect(screen.getByRole("alert")).toHaveTextContent(SAVE_FAILED);
    expect(rowsOf(db, 1)).toEqual({ entries: 9, marks: 3 });
    expect(clearButton()).toBeEnabled();
    expect(gridUndo()).toBeDisabled();
  });
});

// The question's dialog belongs to the grid under the details, so «dialog()» would read that one first.
const pressConfirmOnDetails = (): Promise<void> =>
  fireEvent.press(screen.getByRole("button", { name: CLEAR_CONFIRM }));

describe("match details, a question is open in the session (RF-089, E-065)", () => {
  it("RF-089 E-065: with a question pending the clear changes nothing and the question stays open; after «cancelQuestion» the clear works", async () => {
    await setWindow(PHONE.width, PHONE.height);
    const seeded = seedDetails();
    seedMarks(
      seeded,
      [1, 2, 3, 4, 5].map((row): MarkSeed => [row, "P", 2, "starter"]),
    );
    const { db, store } = seeded;
    await openMatchScreen(1);
    await tap("Jugador 1", "P2");
    expect(store.getState().pending?.kind).toBe("subOrStarter");
    // The question's dialog is a visible Modal over the grid; whether it also covers «Editar» is for a device (T020).
    const [question] = hosts();
    expect(hosts()).toHaveLength(1);
    expect(question?.props.visible).toBe(true);
    await pressEdit();
    await screen.findByLabelText("Local");
    await pressClear();
    await pressConfirmOnDetails();
    expect(savedMarks(db, 1)).toHaveLength(5);
    expect(store.getState().pending?.kind).toBe("subOrStarter");
    expect(store.getState().history).toHaveLength(0);
    await act(async () => store.getState().cancelQuestion());
    await pressClear();
    await pressConfirmOnDetails();
    expect(savedMarks(db, 1)).toEqual([]);
    expect(store.getState().pending).toBeNull();
  });
});
