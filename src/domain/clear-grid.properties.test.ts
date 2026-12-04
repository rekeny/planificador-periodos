import { array, assert, property, tuple } from "fast-check";
import { gridColumns } from "@/domain/column";
import { MAX_STARTERS_PER_PERIOD } from "@/domain/format";
import {
  cellKey,
  cellState,
  starterCount,
  type CellKey,
  type MatchGrid,
} from "@/domain/grid";
import { clearMarks, hasAnyMark } from "@/domain/clear-grid";
import { undoEntryFor, undoLast, type UndoEntry } from "@/domain/undo";
import {
  fullColumnsGridArbitrary,
  gridArbitrary,
  randomGridArbitrary,
} from "../../tests/support/grid-arbitraries";

// Every cell that exists, read from the call-up and the columns, not from the marks.
function existingCells(grid: MatchGrid) {
  return grid.callUp.flatMap((entry) =>
    gridColumns(grid.format, grid.overtimeCount).map((column) => ({
      entryId: entry.id,
      column,
    })),
  );
}

// Keys that name no cell of the grid: ids of callUpOf are 1, 4, 7, ..., so 2 is never a row.
function strayKeys(grid: MatchGrid): readonly CellKey[] {
  return [
    "2:P1",
    `1:OT${grid.overtimeCount + 1}`,
    `1:P${gridColumns(grid.format, 0).length + 1}`,
  ];
}

const withStrays = (grid: MatchGrid): MatchGrid => ({
  ...grid,
  marks: {
    ...grid.marks,
    ...Object.fromEntries(strayKeys(grid).map((key) => [key, "starter"])),
  },
});

const hasMarks = (grid: MatchGrid) => Object.keys(grid.marks).length > 0;

describe("clearMarks and hasAnyMark: properties", () => {
  it("RF-094: hasAnyMark is false exactly when every existing cell is empty, and never true after the clear", () => {
    assert(
      property(gridArbitrary, (grid) => {
        const allEmpty = existingCells(grid).every(
          (cell) => cellState(grid, cell) === "empty",
        );
        expect(hasAnyMark(grid)).toBe(!allEmpty);
        expect(hasAnyMark(clearMarks(grid))).toBe(false);
      }),
    );
  });

  it("RF-094: a key of a cell that does not exist never changes the answer, and the clear removes it", () => {
    assert(
      property(gridArbitrary, (grid) => {
        const noisy = withStrays(grid);
        expect(hasAnyMark(noisy)).toBe(hasAnyMark(grid));
        expect(clearMarks(noisy).marks).toStrictEqual({});
      }),
    );
  });

  it("RF-089: for grids of the three formats, 0-3 overtimes and 0-15 players, the clear keeps the format, the overtimes and the call-up (same references) and leaves no mark", () => {
    assert(
      property(randomGridArbitrary, gridArbitrary, (random, grid) => {
        for (const original of [random, grid]) {
          const before = JSON.stringify(original);
          const cleared = clearMarks(original);
          expect(JSON.stringify(original)).toBe(before);
          expect(cleared).toEqual({ ...original, marks: {} });
          expect(cleared.callUp).toBe(original.callUp);
          expect(cleared.format).toBe(original.format);
          expect(cleared.overtimeCount).toBe(original.overtimeCount);
          expect(Object.keys(cleared.marks)).toEqual([]);
          expect(clearMarks(cleared)).toEqual(cleared);
        }
      }),
    );
  });

  it("RF-093: undoing the clear gives the grid back and leaves the history as it was", () => {
    const historyArbitrary = array(tuple(gridArbitrary, gridArbitrary), {
      maxLength: 3,
    }).map((pairs) =>
      pairs.map(([from, to]): UndoEntry => undoEntryFor(from, to)),
    );
    assert(
      property(
        gridArbitrary.filter(hasMarks),
        historyArbitrary,
        (grid, history) => {
          const cleared = clearMarks(grid);
          const result = undoLast(cleared, [
            ...history,
            undoEntryFor(grid, cleared),
          ]);
          expect(result.grid).toEqual(grid);
          expect(result.history).toEqual(history);
          expect(result.changes.length).toBe(Object.keys(grid.marks).length);
        },
      ),
    );
  });

  it("RF-093: with nothing before it, clear then undo gives the grid back and an empty history, for every grid", () => {
    assert(
      property(gridArbitrary, (grid) => {
        const cleared = clearMarks(grid);
        const result = undoLast(cleared, [undoEntryFor(grid, cleared)]);
        expect(result.grid).toEqual(grid);
        expect(result.history).toEqual([]);
      }),
    );
  });

  it("RF-093 RF-055: undoing the clear of a grid with 5 X in every period never leaves a period above 5 X", () => {
    assert(
      property(fullColumnsGridArbitrary, (grid) => {
        const cleared = clearMarks(grid);
        const { grid: restored } = undoLast(cleared, [
          undoEntryFor(grid, cleared),
        ]);
        expect(restored).toEqual(grid);
        for (const column of gridColumns(grid.format, grid.overtimeCount)) {
          expect(starterCount(restored, column)).toBe(MAX_STARTERS_PER_PERIOD);
        }
      }),
    );
  });

  it("RF-093 RF-086: the clear's entry names exactly the cells that held a mark, and Undo writes each of them back", () => {
    assert(
      property(gridArbitrary, (grid) => {
        const entry = undoEntryFor(grid, clearMarks(grid));
        const keys = entry.map((change) => cellKey(change.cell)).sort();
        expect(keys).toEqual(Object.keys(grid.marks).sort());
        for (const change of entry) {
          expect(change.state).toBe(cellState(grid, change.cell));
        }
      }),
    );
  });
});
