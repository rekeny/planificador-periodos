// T006 of spec 002 (RF-098, RF-099, RF-100, E-043 to E-046, E-048): a player in red is drawn as a whole
// row, from the player column to the last overtime, through the assembled grid and the real view
// (buildMatchView). Read as tests/support/warning-reading.ts describes: the row's colour is the
// background of the name's row in the player column (`rowBackgroundOf`) and of every cell's pressable;
// a light red cell keeps its own fill and, as every other cell, only the grid line (T022, 2026-12-05,
// RF-099: no border of its own, `cellsOffGridLines()` is empty); the text is `GRID_TEXT`.
import "@/i18n";
import {
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import type { MatchGrid as Grid } from "@/domain/grid";
import type { MatchView } from "@/state/match-view";
import { MatchGrid } from "@/ui/grid/match-grid";
import { GRID_TEXT } from "@/ui/theme/grid-colors";
import { LIGHT_RED, RED_ROW } from "@/ui/theme/warning-colors";
import { gridWith, viewOf } from "../../../tests/support/match-view-grid";
import { JUAN, marksIn } from "../../../tests/support/match-view-warnings";
import {
  backgroundOf,
  cellsOf,
  cellsOffGridLines,
  colourOf,
  headerMarks,
  lightRedCells,
  redCells,
  redPlayers,
  rowBackgroundOf,
} from "../../../tests/support/warning-reading";
import {
  E043,
  E046,
  E048,
  pedroGrid,
} from "../../../tests/support/warning-views";
import { restoreWindow, setWindow } from "../../../tests/support/window-size";

const noop = jest.fn();

const grid = (view: MatchView, onTapCell: jest.Mock = noop) => (
  <MatchGrid view={view} onTapCell={onTapCell} onLongPressCell={noop} />
);

async function drawn(source: Grid | MatchView, onTapCell: jest.Mock = noop) {
  await setWindow(1024, 768);
  const view = "rows" in source ? source : viewOf(source);
  return render(grid(view, onTapCell));
}

const nameOf = (n: number) => `Jugador ${n}`;
const rowOf = (n: number) => rowBackgroundOf(screen.getByText(nameOf(n)));
const cellColours = (n: number) =>
  cellsOf(nameOf(n)).map((cell) => [
    String(cell.props.accessibilityLabel).split(": ")[0]?.split(", ")[1],
    backgroundOf(cell),
  ]);
const styleOf = (node: ReturnType<typeof screen.getByText>) =>
  StyleSheet.flatten(node.props.style) ?? {};

afterEach(async () => restoreWindow());

describe("match grid, row in red", () => {
  it("RF-098 RF-099 E-043: Juan's row is RED_ROW in the player column and in every cell, his P5 excepted; his P5 is light red with the grid lines of every cell; no other row is red", async () => {
    await drawn(E043);
    expect(redPlayers()).toEqual(["Jugador 1"]);
    expect(rowOf(1)).toBe(RED_ROW);
    expect(cellColours(1)).toEqual([
      ["P1", RED_ROW],
      ["P2", RED_ROW],
      ["P3", RED_ROW],
      ["P4", RED_ROW],
      ["P5", LIGHT_RED],
      ["P6", RED_ROW],
    ]);
    expect(lightRedCells()).toEqual(["Jugador 1, P5"]);
    expect(cellsOffGridLines()).toEqual([]);
    for (let n = 2; n <= 10; n += 1) {
      expect(rowOf(n)).not.toBe(RED_ROW);
      for (const [, colour] of cellColours(n)) {
        expect(colour).not.toBe(RED_ROW);
        expect(colour).not.toBe(LIGHT_RED);
      }
    }
  });

  it("RF-099 E-043: a light red cell inside a red row is found by its own fill and is not counted as part of the row", async () => {
    await drawn(E043);
    expect(redCells()).toEqual([
      "Jugador 1, P1",
      "Jugador 1, P2",
      "Jugador 1, P3",
      "Jugador 1, P4",
      "Jugador 1, P6",
    ]);
    expect(lightRedCells()).not.toContain("Jugador 1, P1");
    expect(redCells()).not.toContain("Jugador 1, P5");
  });

  it("RF-100 E-043: number, name, counter and the X of every row are GRID_TEXT, and no text of the grid is drawn in another colour", async () => {
    const view = viewOf(E043);
    await drawn(view);
    // Counters repeat between rows (every unmarked row reads the same), so the texts are read in bulk.
    for (const row of view.rows) {
      const counter = `J ${row.counter.played} · D ${row.counter.rested}`;
      for (const text of [row.number, row.name, counter]) {
        for (const node of screen.getAllByText(text)) {
          expect(colourOf(node)).toBe(GRID_TEXT);
        }
      }
    }
    const marks = screen.getAllByText("X");
    expect(marks).toHaveLength(5);
    for (const mark of marks) expect(colourOf(mark)).toBe(GRID_TEXT);
    for (const text of screen.queryAllByText(/./)) {
      const colour = colourOf(text);
      expect(colour === undefined || colour === GRID_TEXT).toBe(true);
    }
  });

  it("RF-100: the X and the circle of a circled X in a red row are GRID_TEXT", async () => {
    const marks = {
      ...marksIn(JUAN, ["P1", "P2", "P3"]),
      ...marksIn(JUAN, ["P4"], "sub"),
    };
    await drawn(gridWith({ players: 10, marks }));
    expect(redPlayers()).toEqual(["Jugador 1"]);
    const cell = cellsOf(nameOf(1))[3];
    if (cell === undefined) throw new Error("no P4 cell");
    const circled = within(cell).getByText("X");
    expect(colourOf(circled)).toBe(GRID_TEXT);
    const circle = circled.parent;
    if (circle === null) throw new Error("the X has no circle around it");
    expect(styleOf(circle).borderWidth).toBe(2);
    expect(styleOf(circle).borderColor).toBe(GRID_TEXT);
  });

  it("RF-098 E-044: Pedro's row is RED_ROW in a complete window and the rows of the others are not", async () => {
    await drawn(pedroGrid(5));
    expect(redPlayers()).toEqual(["Jugador 1"]);
    for (const [, colour] of cellColours(1)) expect(colour).toBe(RED_ROW);
    expect(rowOf(2)).not.toBe(RED_ROW);
    expect(rowOf(3)).not.toBe(RED_ROW);
  });

  it("RF-098 E-045: no row is RED_ROW while a period of the window has fewer than 5 X, Pedro included", async () => {
    await drawn(pedroGrid(3));
    expect(redPlayers()).toEqual([]);
    expect(redCells()).toEqual([]);
    expect(rowOf(1)).not.toBe(RED_ROW);
  });

  it("RF-098 RF-099 E-046: after Juan's P4 is emptied his row is not red and his P4 and P5 are light red with the grid lines of every cell", async () => {
    await drawn(E046);
    expect(redPlayers()).toEqual([]);
    expect(redCells()).toEqual([]);
    expect(lightRedCells()).toEqual(["Jugador 1, P4", "Jugador 1, P5"]);
    expect(cellsOffGridLines()).toEqual([]);
  });

  it.each([
    ["E-046", 2, E046],
    ["E-043", 1, E043],
  ] as const)(
    "RF-099 %s: no cell has a border of its own: every cell, the %i light red ones included, has the grid lines, and none has borderWidth 2",
    async (_example, expected, source) => {
      await drawn(source);
      expect(lightRedCells()).toHaveLength(expected);
      expect(cellsOffGridLines()).toEqual([]);
      const wide = screen
        .getAllByRole("button")
        .filter((cell) => styleOf(cell).borderWidth === 2);
      expect(wide).toEqual([]);
    },
  );

  it("RF-098 E-043: Juan has 4 X in the window, fewer rests than the rule asks, and is still drawn red with every mark kept and tappable, the P6 one included", async () => {
    const onTapCell = jest.fn();
    await drawn(E043, onTapCell);
    expect(rowOf(1)).toBe(RED_ROW);
    const cells = cellsOf(nameOf(1));
    const marked = cells.filter((cell) =>
      String(cell.props.accessibilityLabel).includes("X, titular"),
    );
    expect(marked).toHaveLength(5);
    const p6 = cells[5];
    expect(String(p6?.props.accessibilityLabel)).toContain("X, titular");
    if (p6 === undefined) return;
    await fireEvent.press(p6);
    expect(onTapCell).toHaveBeenCalledTimes(1);
  });

  it("RF-098 E-048: Juan's P6 and overtime (key OT1, shown as «PR1») cells are RED_ROW, with no light red, no border and no «!», and the headers of P6 and the overtime have no mark", async () => {
    await drawn(E048);
    expect(redPlayers()).toEqual(["Jugador 1"]);
    expect(Object.fromEntries(cellColours(1))).toEqual({
      P1: RED_ROW,
      P2: RED_ROW,
      P3: RED_ROW,
      P4: RED_ROW,
      P5: LIGHT_RED,
      P6: RED_ROW,
      // The cell's label shows the overtime as «PR1»; its key in the grid (and in the marks) is OT1.
      PR1: RED_ROW,
    });
    expect(lightRedCells()).toEqual(["Jugador 1, P5"]);
    expect(cellsOffGridLines()).toEqual([]);
    expect(Object.keys(headerMarks()).sort()).toEqual([
      "P1",
      "P2",
      "P3",
      "P4",
      "P5",
    ]);
  });
});
