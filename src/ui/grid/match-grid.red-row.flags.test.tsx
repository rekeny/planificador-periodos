// T006 of spec 002 (RF-098, RF-100, E-043, E-046): the odd data and the sequences of the row in red,
// through the assembled grid: the colour follows the flag of the view alone, every row can be red, a
// long name stays dark on one line, a change of the view repaints the whole row at once and the border
// adds no size. Read as tests/support/warning-reading.ts describes (the first file of this pair,
// match-grid.red-row.test.tsx, has the examples).
import "@/i18n";
import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import type { MatchGrid as Grid } from "@/domain/grid";
import type { MatchView } from "@/state/match-view";
import { MatchGrid } from "@/ui/grid/match-grid";
import { GRID_TEXT } from "@/ui/theme/grid-colors";
import { RED_ROW } from "@/ui/theme/warning-colors";
import {
  entriesOf,
  gridWith,
  viewOf,
} from "../../../tests/support/match-view-grid";
import { JUAN, marksIn } from "../../../tests/support/match-view-warnings";
import {
  backgroundOf,
  cellsOf,
  colourOf,
  lightRedCells,
  redCells,
  redPlayers,
  rowBackgroundOf,
} from "../../../tests/support/warning-reading";
import { calmGrid, E043, E046 } from "../../../tests/support/warning-views";
import { restoreWindow, setWindow } from "../../../tests/support/window-size";

const noop = jest.fn();

const grid = (view: MatchView) => (
  <MatchGrid view={view} onTapCell={noop} onLongPressCell={noop} />
);

async function drawn(source: Grid | MatchView) {
  await setWindow(1024, 768);
  return render(grid("rows" in source ? source : viewOf(source)));
}

const cellColours = (n: number) =>
  cellsOf(`Jugador ${n}`).map((cell) => backgroundOf(cell));
const styleOf = (node: ReturnType<typeof screen.getByText>) =>
  StyleSheet.flatten(node.props.style) ?? {};

afterEach(async () => restoreWindow());

describe("match grid, row in red, odd data and sequences", () => {
  it("RF-098: the colour follows the flag alone: a row flagged in a grid with no warning is red, a light red cell in a row flagged not in red does not redden it", async () => {
    const calm = viewOf(calmGrid());
    await drawn({
      ...calm,
      rows: calm.rows.map((row, i) => ({ ...row, isInRed: i === 0 })),
    });
    expect(redPlayers()).toEqual(["Jugador 1"]);
    for (const colour of cellColours(1)) expect(colour).toBe(RED_ROW);
    await screen.unmount();

    const juan = viewOf(E043);
    await drawn({
      ...juan,
      rows: juan.rows.map((row) => ({ ...row, isInRed: false })),
    });
    expect(redPlayers()).toEqual([]);
    expect(redCells()).toEqual([]);
    expect(lightRedCells()).toEqual(["Jugador 1, P5"]);
  });

  it("RF-098: a view where every row is in red draws every row and every cell RED_ROW", async () => {
    const calm = viewOf(calmGrid());
    await drawn({
      ...calm,
      rows: calm.rows.map((row) => ({ ...row, isInRed: true })),
    });
    expect(redPlayers()).toHaveLength(calm.rows.length);
    expect(redCells()).toHaveLength(calm.rows.length * calm.columns.length);
  });

  it("RF-100: a name of 40 characters and a number of two digits in a red row are GRID_TEXT, on one line, with an ellipsis", async () => {
    const long = "Ab".repeat(20);
    const [first, ...others] = entriesOf(10);
    if (first === undefined) throw new Error("no entries");
    const callUp = [{ ...first, name: long, number: "12" }, ...others];
    const marks = marksIn(JUAN, ["P1", "P2", "P3", "P4"]);
    await drawn(gridWith({ callUp, marks }));
    const name = screen.getByText(long);
    expect(rowBackgroundOf(name)).toBe(RED_ROW);
    expect(colourOf(name)).toBe(GRID_TEXT);
    expect(name.props.numberOfLines).toBe(1);
    expect(name.props.ellipsizeMode).toBe("tail");
    expect(colourOf(screen.getByText("12"))).toBe(GRID_TEXT);
  });

  it("RF-098 E-043 E-046: re-rendered from E-043 to E-046 and back, Juan's row changes at once, the player column and the cells together", async () => {
    const view = await drawn(E043);
    expect(redPlayers()).toEqual(["Jugador 1"]);
    expect(redCells()).toHaveLength(5);

    await view.rerender(grid(viewOf(E046)));
    expect(redPlayers()).toEqual([]);
    expect(redCells()).toEqual([]);
    expect(lightRedCells()).toEqual(["Jugador 1, P4", "Jugador 1, P5"]);

    await view.rerender(grid(viewOf(E043)));
    expect(redPlayers()).toEqual(["Jugador 1"]);
    expect(redCells()).toHaveLength(5);
    expect(lightRedCells()).toEqual(["Jugador 1, P5"]);
  });

  it("RF-097 RF-098: a red row keeps the size of the others: every cell has the same width and height and the border adds no margin or padding", async () => {
    await drawn(E043);
    const cells = screen.getAllByRole("button");
    const sizes = new Set(
      cells.map((cell) => `${styleOf(cell).width}x${styleOf(cell).height}`),
    );
    expect(sizes.size).toBe(1);
    for (const cell of cells) {
      for (const key of Object.keys(styleOf(cell))) {
        expect(key).not.toMatch(/^(margin|padding)/);
      }
    }
  });
});
