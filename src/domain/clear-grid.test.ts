import { gridColumns, type Column } from "@/domain/column";
import type { Format } from "@/domain/format";
import {
  cellKey,
  cellState,
  type CallUp,
  type CellKey,
  type Mark,
  type MatchGrid,
} from "@/domain/grid";
import { clearMarks, hasAnyMark } from "@/domain/clear-grid";
import { callUpOf } from "../../tests/support/grid-arbitraries";

const period = (number: number): Column => ({ kind: "period", number });
const overtime = (number: number): Column => ({ kind: "overtime", number });

// `marks` lists [row, column, mark] triples; the row is the position in the call-up.
type Triples = readonly (readonly [number, Column, Mark])[];

function marksOf(callUp: CallUp, triples: Triples, stray: readonly CellKey[]) {
  const marks: Partial<Record<CellKey, Mark>> = {};
  for (const [row, column, mark] of triples) {
    marks[cellKey({ entryId: callUp[row]?.id ?? -1, column })] = mark;
  }
  for (const key of stray) marks[key] = "starter";
  return marks;
}

function gridWith(
  options: {
    format?: Format;
    overtimeCount?: number;
    players?: number;
    marks?: Triples;
    stray?: readonly CellKey[]; // keys of cells that do not exist, marked as X
  } = {},
): MatchGrid {
  const callUp = callUpOf(options.players ?? 10);
  return {
    format: options.format ?? 6,
    overtimeCount: options.overtimeCount ?? 0,
    callUp,
    marks: marksOf(callUp, options.marks ?? [], options.stray ?? []),
  };
}

function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null) {
    for (const inner of Object.values(value)) deepFreeze(inner);
    Object.freeze(value);
  }
  return value;
}

const STRAY_KEYS: readonly CellKey[] = [
  "2:P1", // a row that is not in the call-up
  "1:OT3", // past overtimeCount (2)
  "1:P7", // past the periods of the format (6)
  "1:P0",
  "1:OT0",
];

describe("clearMarks", () => {
  it("RF-089 E-034: leaves no mark and keeps the 10 rows, the 6 columns and the format", () => {
    const grid = gridWith({
      marks: [
        ...[0, 1, 2, 3, 4].flatMap((row) =>
          [1, 2, 3, 4, 5].map((n) => [row, period(n), "starter"] as const),
        ),
        ...[0, 1, 2, 3].map((row) => [row, period(6), "starter"] as const),
        [4, period(6), "sub"],
      ],
    });
    expect(hasAnyMark(grid)).toBe(true);
    const cleared = clearMarks(grid);
    expect(hasAnyMark(cleared)).toBe(false);
    expect(cleared.marks).toStrictEqual({});
    expect(cleared.callUp).toHaveLength(10);
    expect(gridColumns(cleared.format, cleared.overtimeCount)).toHaveLength(6);
    expect(cleared.format).toBe(6);
    for (const entry of cleared.callUp) {
      for (const column of gridColumns(6, 0)) {
        expect(cellState(cleared, { entryId: entry.id, column })).toBe("empty");
      }
    }
  });

  it("RF-089 E-035: with 2 overtimes that have marks, the overtimes stay and every cell of both is empty", () => {
    const grid = gridWith({
      overtimeCount: 2,
      marks: [
        [0, period(1), "starter"],
        [0, overtime(1), "starter"],
        [1, overtime(1), "sub"],
        [2, overtime(2), "starter"],
        [9, overtime(2), "sub"],
      ],
    });
    const cleared = clearMarks(grid);
    expect(cleared.overtimeCount).toBe(2);
    for (const entry of cleared.callUp) {
      for (const column of [overtime(1), overtime(2)]) {
        expect(cellState(cleared, { entryId: entry.id, column })).toBe("empty");
      }
    }
    expect(hasAnyMark(cleared)).toBe(false);
  });

  it("RF-089: an empty call-up and a grid of one player work, with and without marks", () => {
    const none = gridWith({ players: 0 });
    expect(hasAnyMark(none)).toBe(false);
    expect(clearMarks(none)).toEqual(none);
    expect(hasAnyMark(gridWith({ players: 0, stray: ["1:P1"] }))).toBe(false);
    const one = gridWith({ players: 1, marks: [[0, period(3), "starter"]] });
    expect(hasAnyMark(one)).toBe(true);
    expect(clearMarks(one)).toEqual(gridWith({ players: 1 }));
    expect(hasAnyMark(gridWith({ players: 1 }))).toBe(false);
    expect(clearMarks(gridWith({ players: 1 }))).toEqual(
      gridWith({ players: 1 }),
    );
  });

  it("RF-089: never mutates its argument, keeps the same references and is idempotent", () => {
    const grid = deepFreeze(
      gridWith({
        overtimeCount: 1,
        marks: [
          [0, period(1), "starter"],
          [3, overtime(1), "sub"],
        ],
        stray: ["2:P1"],
      }),
    );
    const snapshot = JSON.stringify(grid);
    const cleared = clearMarks(grid);
    expect(JSON.stringify(grid)).toBe(snapshot);
    expect(cleared).not.toBe(grid);
    expect(cleared.callUp).toBe(grid.callUp);
    expect(cleared.format).toBe(grid.format);
    expect(cleared.overtimeCount).toBe(grid.overtimeCount);
    expect(clearMarks(cleared)).toEqual(cleared);
    expect(hasAnyMark(grid)).toBe(true);
    expect(JSON.stringify(grid)).toBe(snapshot);
  });

  it("RF-089 RF-094: removes a stray mark too, and returns marks: {} and not undefined", () => {
    const cleared = clearMarks(gridWith({ stray: STRAY_KEYS }));
    expect(cleared.marks).toStrictEqual({});
    expect(Object.keys(cleared.marks)).toEqual([]);
  });
});

describe("hasAnyMark", () => {
  it("RF-094 E-042: a grid with no mark has none, and clearing it gives a grid equal to the input", () => {
    const grid = gridWith({ overtimeCount: 1 });
    expect(hasAnyMark(grid)).toBe(false);
    expect(clearMarks(grid)).toEqual(grid);
  });

  it.each<[string, Parameters<typeof gridWith>[0]]>([
    ["one circled X", { marks: [[2, period(3), "sub"]] }],
    ["the first row, first column", { marks: [[0, period(1), "starter"]] }],
    ["the last row, first column", { marks: [[9, period(1), "starter"]] }],
    ["the first row, last period", { marks: [[0, period(6), "starter"]] }],
    ["the last row, last period", { marks: [[9, period(6), "sub"]] }],
    [
      "the last cell of the last overtime",
      { overtimeCount: 3, marks: [[9, overtime(3), "starter"]] },
    ],
    [
      "the first cell of the first overtime",
      { overtimeCount: 3, marks: [[0, overtime(1), "sub"]] },
    ],
  ])("RF-094 E-042: %s makes it true", (_name, options) => {
    expect(hasAnyMark(gridWith(options))).toBe(true);
  });

  it.each<Format>([4, 6, 8])(
    "RF-094: format %i, a single mark in each existing cell, X or circled X, is found",
    (format) => {
      const overtimeCount = 2;
      const columns = gridColumns(format, overtimeCount);
      for (const mark of ["starter", "sub"] as const) {
        for (let row = 0; row < 10; row += 1) {
          for (const column of columns) {
            const grid = gridWith({
              format,
              overtimeCount,
              marks: [[row, column, mark]],
            });
            expect(hasAnyMark(grid)).toBe(true);
            expect(hasAnyMark(clearMarks(grid))).toBe(false);
          }
        }
      }
    },
  );

  it.each<Mark>(["starter", "sub"])(
    "RF-094: a %s alone makes it true (a mutant that looks at one kind only survives otherwise)",
    (mark) => {
      expect(hasAnyMark(gridWith({ marks: [[4, period(2), mark]] }))).toBe(
        true,
      );
    },
  );

  it.each(STRAY_KEYS)(
    "RF-094: the key %s of a cell that does not exist does not make it true",
    (key) => {
      const grid = gridWith({ overtimeCount: 2, stray: [key] });
      // The key of a stray cell is never one of the existing ones.
      expect(hasAnyMark(grid)).toBe(false);
    },
  );

  it("RF-094: a stray key next to an existing mark does not hide it, and next to none does not invent it", () => {
    expect(
      hasAnyMark(
        gridWith({ stray: STRAY_KEYS, marks: [[0, period(1), "sub"]] }),
      ),
    ).toBe(true);
    expect(hasAnyMark(gridWith({ stray: STRAY_KEYS }))).toBe(false);
  });

  it("RF-094: a mark in an overtime that the grid does not have (OT2 with 1 overtime) is not a mark", () => {
    const grid = gridWith({
      overtimeCount: 1,
      marks: [[0, overtime(2), "starter"]],
    });
    expect(hasAnyMark(grid)).toBe(false);
  });
});
