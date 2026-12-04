// T003: the examples of the row in red of spec 002 (E-043 to E-046 and E-048), pinned at the view.
// Spec 002 draws the player in red as a whole row but does not change who is in red (RF-098: the
// conditions of RF-063 and RF-064 stay), so these tests describe what the view already says. The
// grids go straight to the real evaluateWarnings and buildMatchView; the expected values are written
// by hand from spec.md, never taken from the domain. The row's colour itself is T006.
import {
  incompleteUpTo,
  JUAN,
  marksIn,
  NOTHING,
  pedroGrid,
  warningsOf,
  type Marks,
  type WarningReading,
} from "../../tests/support/match-view-warnings";
import { gridWith, viewOf } from "../../tests/support/match-view-grid";
import type { MatchView, RowView } from "@/state/match-view";
import type { MatchGrid } from "@/domain/grid";
import type { PlayerCounter } from "@/domain/counter";

const PEDRO = 100;

// E-043: 6 periods, 10 players, Juan with an X in P1, P2, P3, P4 and P6.
const JUAN_E043: Marks = marksIn(JUAN, ["P1", "P2", "P3", "P4", "P6"]);
// E-046: the same after the coach taps Juan's X in P4.
const JUAN_E046: Marks = marksIn(JUAN, ["P1", "P2", "P3", "P6"]);
// E-048: 6 periods + 1 overtime, Juan with an X in P1-P4, P6 and the overtime.
const JUAN_E048: Marks = marksIn(JUAN, ["P1", "P2", "P3", "P4", "P6", "OT1"]);

type Row = readonly [
  name: string,
  grid: MatchGrid,
  expected: WarningReading,
  counted: { readonly entryId: number; readonly counter: PlayerCounter },
];

/** The row of the first player (Juan, or Pedro in the grids of E-044 and E-045). */
function firstRow(view: MatchView): RowView {
  const row = view.rows[0];
  if (row === undefined) throw new Error("the view has no rows");
  return row;
}

const ROWS: readonly Row[] = [
  [
    "E-043 (Juan with X in P1-P4 and P6)",
    gridWith({ players: 10, marks: JUAN_E043 }),
    {
      ...NOTHING,
      inRed: [JUAN],
      lightRed: ["100:P5"],
      headerMarks: incompleteUpTo(5),
      ruleImpossible: true,
      legend: ["lightRedCell", "playerInRed", "incompletePeriod"],
    },
    { entryId: JUAN, counter: { played: 5, rested: 1 } },
  ],
  [
    "E-044 (P1-P5 with 5 X each, Pedro only in P1)",
    pedroGrid(5),
    {
      ...NOTHING,
      inRed: [PEDRO],
      // Players 101 and 102 have X in P1, P3 and P5 only (3 of the 5 window periods), so their two
      // empty cells must stay empty: light red, as in E-001. Neither is in red.
      lightRed: ["101:P2", "101:P4", "102:P2", "102:P4"],
      ruleImpossible: true,
      legend: ["lightRedCell", "playerInRed"],
    },
    { entryId: PEDRO, counter: { played: 1, rested: 5 } },
  ],
  [
    "E-045 (the situation of E-005: P5 with 3 X, Pedro only in P1)",
    pedroGrid(3),
    {
      ...NOTHING,
      headerMarks: { P5: "incomplete" },
      legend: ["incompletePeriod"],
    },
    { entryId: PEDRO, counter: { played: 1, rested: 5 } },
  ],
  [
    "E-046 (E-043 after Juan's P4 is emptied)",
    gridWith({ players: 10, marks: JUAN_E046 }),
    {
      ...NOTHING,
      lightRed: ["100:P4", "100:P5"],
      headerMarks: incompleteUpTo(5),
      legend: ["lightRedCell", "incompletePeriod"],
    },
    { entryId: JUAN, counter: { played: 4, rested: 2 } },
  ],
  [
    "E-048 (6 periods + 1 overtime, Juan with X in P1-P4, P6 and OT1)",
    gridWith({ players: 10, overtimeCount: 1, marks: JUAN_E048 }),
    {
      ...NOTHING,
      inRed: [JUAN],
      lightRed: ["100:P5"],
      headerMarks: incompleteUpTo(5),
      ruleImpossible: true,
      legend: ["lightRedCell", "playerInRed", "incompletePeriod"],
    },
    { entryId: JUAN, counter: { played: 6, rested: 1 } },
  ],
];

describe("match view, the row in red of spec 002", () => {
  it.each(ROWS)(
    "RF-098 RF-101 E-043 E-044 E-045 E-046 E-048: the view of %s flags exactly its rows in red, light red cells, header marks, general warning and legend, and its counter",
    (_name, grid, expected, { entryId, counter }) => {
      const view = viewOf(grid);
      expect(warningsOf(grid)).toEqual(expected);
      expect(view.rows.find((row) => row.entryId === entryId)?.counter).toEqual(
        counter,
      );
    },
  );

  it("RF-098 RF-101 E-043: only Juan's row is flagged, only his P5 is light red (his P6 is not) and the legend names the row in red between the light red cell and the period mark", () => {
    const view = viewOf(gridWith({ players: 10, marks: JUAN_E043 }));
    expect(view.rows.filter((row) => row.isInRed).map((r) => r.number)).toEqual(
      ["1"],
    );
    const juan = firstRow(view);
    expect(juan.cells.map((cell) => cell.isLightRed)).toEqual([
      false,
      false,
      false,
      false,
      true,
      false,
    ]);
    expect(view.columns.map((column) => column.headerMark)).toEqual([
      "incomplete",
      "incomplete",
      "incomplete",
      "incomplete",
      "incomplete",
      null,
    ]);
    expect(view.legend).toEqual([
      "lightRedCell",
      "playerInRed",
      "incompletePeriod",
    ]);
  });

  it("RF-098 E-043: Juan's fourth X in the window leaves him one rest where the rule asks for two, and the app only warns: his row is in red and every X he has is kept", () => {
    const view = viewOf(gridWith({ players: 10, marks: JUAN_E043 }));
    const juan = firstRow(view);
    expect(juan.isInRed).toBe(true);
    expect(juan.cells.map((cell) => cell.state)).toEqual([
      "starter",
      "starter",
      "starter",
      "starter",
      "empty",
      "starter",
    ]);
  });

  it("RF-098 E-048: with an overtime, P6 and OT1 are never light red and their headers carry no mark, while Juan's row is in red", () => {
    const view = viewOf(
      gridWith({ players: 10, overtimeCount: 1, marks: JUAN_E048 }),
    );
    const juan = firstRow(view);
    const byKey = (key: string) => juan.cells.find((cell) => cell.key === key);
    expect(juan.isInRed).toBe(true);
    expect(byKey("100:P6")?.isLightRed).toBe(false);
    expect(byKey("100:OT1")?.isLightRed).toBe(false);
    expect(byKey("100:P6")?.state).toBe("starter");
    expect(byKey("100:OT1")?.state).toBe("starter");
    const mark = (key: string) =>
      view.columns.find((column) => column.key === key)?.headerMark;
    expect(mark("P6")).toBeNull();
    expect(mark("OT1")).toBeNull();
  });

  it("RF-098: a single row in red flags only that row, and a grid where every row is in red flags every row, with no other flag changed", () => {
    const only = warningsOf(
      gridWith({ players: 1, marks: marksIn(JUAN, ["P1", "P2", "P3", "P4"]) }),
    );
    expect(only.inRed).toEqual([100]);
    expect(only.lightRed).toEqual(["100:P5"]);

    const marks = Object.assign(
      {},
      ...[100, 101, 102, 103, 104].map((id) =>
        marksIn(id, ["P1", "P2", "P3", "P4"]),
      ),
    ) as Marks;
    const everyone = warningsOf(gridWith({ players: 5, marks }));
    expect(everyone.inRed).toEqual([100, 101, 102, 103, 104]);
    expect(everyone.lightRed).toEqual([
      "100:P5",
      "101:P5",
      "102:P5",
      "103:P5",
      "104:P5",
    ]);
  });

  it("RF-098 E-043 E-046: the same grid built before and after the tap on Juan's P4 goes from in red to not in red, and in red again when P4 is marked again", () => {
    const inRed = (marks: Marks) =>
      firstRow(viewOf(gridWith({ players: 10, marks }))).isInRed;
    expect(inRed(JUAN_E043)).toBe(true);
    expect(inRed(JUAN_E046)).toBe(false);
    expect(inRed({ ...JUAN_E046, "100:P4": "starter" })).toBe(true);
  });
});
