import type { Column } from "@/domain/column";
import {
  cellKey,
  cellState,
  starterCount,
  type CellKey,
  type Mark,
  type MatchGrid,
} from "@/domain/grid";
import { clearMarks } from "@/domain/clear-grid";
import { undoEntryFor, undoLast } from "@/domain/undo";
import { callUpOf } from "../../tests/support/grid-arbitraries";

const period = (number: number): Column => ({ kind: "period", number });
const overtime = (number: number): Column => ({ kind: "overtime", number });

// Entry ids of callUpOf are 1, 4, 7, ...: the first two rows are Ana and Bea.
const ANA = 1;
const BEA = 4;

// `marks` lists [row, column, mark] triples; the row is the position in the call-up.
function gridWith(
  options: {
    overtimeCount?: number;
    marks?: readonly (readonly [number, Column, Mark])[];
    stray?: readonly CellKey[]; // keys of cells that do not exist, marked as X
  } = {},
): MatchGrid {
  const callUp = callUpOf(10);
  const marks: Partial<Record<CellKey, Mark>> = {};
  for (const [row, column, mark] of options.marks ?? []) {
    marks[cellKey({ entryId: callUp[row]?.id ?? -1, column })] = mark;
  }
  for (const key of options.stray ?? []) marks[key] = "starter";
  return {
    format: 6,
    overtimeCount: options.overtimeCount ?? 0,
    callUp,
    marks,
  };
}

const withMark = (
  grid: MatchGrid,
  entryId: number,
  column: Column,
  mark: Mark,
): MatchGrid => ({
  ...grid,
  marks: { ...grid.marks, [cellKey({ entryId, column })]: mark },
});

const STRAY_KEYS: readonly CellKey[] = [
  "2:P1",
  "1:OT3",
  "1:P7",
  "1:P0",
  "1:OT0",
];

describe("the clear and Undo", () => {
  const empty = () => gridWith({});
  const entryOfClear = (grid: MatchGrid) =>
    undoEntryFor(grid, clearMarks(grid));

  it("RF-093 E-041: Undo brings back Ana's P1 and Bea's P6 at once; the second Undo removes Bea's P6", () => {
    const start = empty();
    const afterAna = withMark(start, ANA, period(1), "starter");
    const afterBea = withMark(afterAna, BEA, period(6), "starter");
    const history = [
      undoEntryFor(start, afterAna),
      undoEntryFor(afterAna, afterBea),
      entryOfClear(afterBea),
    ];
    const cleared = clearMarks(afterBea);

    const first = undoLast(cleared, history);
    expect(first.grid).toEqual(afterBea);
    expect(first.history).toEqual(history.slice(0, 2));
    expect(first.changes).toHaveLength(2);

    const second = undoLast(first.grid, first.history);
    expect(second.grid).toEqual(afterAna);
    expect(cellState(second.grid, { entryId: BEA, column: period(6) })).toBe(
      "empty",
    );
    expect(second.history).toEqual(history.slice(0, 1));
  });

  it("RF-093: mark, clear, mark another cell, Undo, Undo: the new mark goes, then the first marks come back", () => {
    const start = empty();
    const marked = withMark(start, ANA, period(1), "starter");
    const cleared = clearMarks(marked);
    const remarked = withMark(cleared, BEA, period(2), "sub");
    const history = [
      undoEntryFor(start, marked),
      entryOfClear(marked),
      undoEntryFor(cleared, remarked),
    ];

    const first = undoLast(remarked, history);
    expect(first.grid).toEqual(cleared);
    expect(first.history).toEqual(history.slice(0, 2));

    const second = undoLast(first.grid, first.history);
    expect(second.grid).toEqual(marked);
    expect(second.history).toEqual(history.slice(0, 1));
  });

  it("RF-093 RF-086: after an overtime was removed, the cells of that overtime are skipped and every other mark comes back", () => {
    const full = gridWith({
      overtimeCount: 1,
      marks: [
        ...[0, 1, 2, 3, 4].map((row) => [row, period(1), "starter"] as const),
        [5, period(1), "sub"],
        [0, overtime(1), "starter"],
        [1, overtime(1), "sub"],
      ],
    });
    const entry = entryOfClear(full);
    const withoutOvertime: MatchGrid = {
      ...clearMarks(full),
      overtimeCount: 0,
    };

    const result = undoLast(withoutOvertime, [entry]);
    const expected = { ...full, overtimeCount: 0 };
    expect(result.grid.marks).toEqual(
      Object.fromEntries(
        Object.entries(full.marks).filter(([key]) => !key.includes("OT")),
      ),
    );
    expect(result.grid).toEqual({ ...expected, marks: result.grid.marks });
    expect(starterCount(result.grid, period(1))).toBe(5);
    expect(result.changes).toHaveLength(6);
  });

  it("RF-093 RF-094: a stray key is not brought back by Undo, and the real marks are", () => {
    const real = [0, period(2), "starter"] as const;
    const grid = gridWith({
      overtimeCount: 2,
      marks: [real],
      stray: STRAY_KEYS,
    });
    const cleared = clearMarks(grid);
    const result = undoLast(cleared, [entryOfClear(grid)]);
    expect(result.grid.marks).toEqual(
      gridWith({ overtimeCount: 2, marks: [real] }).marks,
    );
    expect(result.changes).toHaveLength(1);
  });
});
