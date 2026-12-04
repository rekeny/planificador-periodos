// T008 of spec 002 (RF-095, RF-096, RF-098, E-047): the lines and the alternating shading of the
// assembled grid, through MatchGrid and the real view (buildMatchView). How it is read, as the plan says:
//   - the style is read flattened (`StyleSheet.flatten`); a line is the width and colour of the right and
//     bottom edge (the edge's own key, or `borderWidth` / `borderColor`), 1 point in GRID_LINE, and 0 on
//     the top and left edge so two neighbours never draw a double line;
//   - the box of a header cell or of a player's row is the nearest view, at or above its Text, that has a
//     background (the same rule as `rowBackgroundOf`); a light red cell keeps its 2-point
//     LIGHT_RED_BORDER on all four edges instead of the line (RF-099);
//   - the corner above the player column has no testID: it is the first element inside the 100 pt wrapper.
// The sizes are in match-grid.lines.layout.test.tsx.
import "@/i18n";
import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import type { MatchGrid as Grid } from "@/domain/grid";
import type { MatchView } from "@/state/match-view";
import { MatchGrid } from "@/ui/grid/match-grid";
import {
  GRID_LINE,
  GRID_TEXT,
  HEADER_ROW,
  ROW_BASE,
  ROW_SHADE,
} from "@/ui/theme/grid-colors";
import {
  LIGHT_RED,
  LIGHT_RED_BORDER,
  RED_ROW,
  WARNING_BANNER,
} from "@/ui/theme/warning-colors";
import { gridWith, viewOf } from "../../../tests/support/match-view-grid";
import {
  backgroundOf,
  cellsOf,
  colourOf,
  lightRedCells,
} from "../../../tests/support/warning-reading";
import { calmGrid, E002, E007 } from "../../../tests/support/warning-views";
import { restoreWindow, setWindow } from "../../../tests/support/window-size";

type Host = ReturnType<typeof screen.getByText>;
type Style = Record<string, unknown>;
type Side = "Top" | "Right" | "Bottom" | "Left";

const flat = (node: Host): Style =>
  (StyleSheet.flatten(node.props.style) ?? {}) as Style;
const widthOn = (style: Style, side: Side): number =>
  Number(style[`border${side}Width`] ?? style.borderWidth ?? 0);
const colourOn = (style: Style, side: Side): unknown =>
  style[`border${side}Color`] ?? style.borderColor;

/** The right and bottom edge as data, to compare: "1/1/#9ca3af". */
const edges = (style: Style): string =>
  [
    widthOn(style, "Right"),
    widthOn(style, "Bottom"),
    colourOn(style, "Right") === colourOn(style, "Bottom")
      ? colourOn(style, "Right")
      : "different colours",
  ].join("/");
const LINES = `1/1/${GRID_LINE}`;
const LIGHT_RED_EDGES = `2/2/${LIGHT_RED_BORDER}`;

function expectLines(style: Style): void {
  expect(edges(style)).toBe(LINES);
  expect([widthOn(style, "Top"), widthOn(style, "Left")]).toEqual([0, 0]);
}

function boxOf(node: Host): Host {
  for (let at: Host | null = node; at !== null; at = at.parent) {
    if (flat(at).backgroundColor !== undefined) return at;
  }
  throw new Error("No view with a background at or above the text");
}

function cornerOf(): Host {
  let wrapper: Host | null = screen.getByText("Jugador 1").parent;
  while (wrapper !== null && flat(wrapper).width !== 100) {
    wrapper = wrapper.parent;
  }
  const [corner] = wrapper?.queryAll(() => true) ?? [];
  if (corner === undefined) throw new Error("The corner is missing");
  return corner;
}

const allCells = (): Host[] =>
  screen.queryAllByRole("button", { name: /, (P|PR)\d+: / });
/** A header cell is the view that holds the title Text and, if any, the mark. */
const headerBox = (title: string): Host => {
  const box = screen.getByText(title).parent;
  if (box === null) throw new Error(`The header ${title} has no view`);
  return box;
};
const nameOf = (n: number) => `Jugador ${n}`;
const rowBox = (n: number): Host => boxOf(screen.getByText(nameOf(n)));

async function drawn(source: Grid | MatchView) {
  await setWindow(1024, 768);
  const view = "rows" in source ? source : viewOf(source);
  return render(
    <MatchGrid view={view} onTapCell={jest.fn()} onLongPressCell={jest.fn()} />,
  );
}

afterEach(async () => restoreWindow());

describe("match grid, a line around every cell (RF-095)", () => {
  it.each([
    ["E-047, empty and X cells", E007, 0],
    ["a circled X and the two light red cells of E-002", E002, 2],
  ])(
    "RF-095 E-047: every cell of %s has the right and bottom line in GRID_LINE, a light red cell its 2-point border instead",
    async (_name, grid, lightRed) => {
      await drawn(grid);
      expect(lightRedCells()).toHaveLength(lightRed);
      const cells = allCells();
      expect(cells).toHaveLength(60);
      for (const cell of cells) {
        if (backgroundOf(cell) === LIGHT_RED) {
          expect(edges(flat(cell))).toBe(LIGHT_RED_EDGES);
        } else {
          expectLines(flat(cell));
        }
      }
    },
  );

  it("RF-095 E-047: every header cell and the corner are HEADER_ROW with the same lines, and the header texts and marks are GRID_TEXT", async () => {
    await drawn(E007);
    for (const title of ["P1", "P2", "P3", "P4", "P5", "P6"]) {
      const text = screen.getByText(title);
      const box = flat(headerBox(title));
      expect(box.backgroundColor).toBe(HEADER_ROW);
      expectLines(box);
      expect(colourOf(text)).toBe(GRID_TEXT);
    }
    const mark = screen.getByTestId("column-mark-P5");
    expect(colourOf(mark)).toBe(GRID_TEXT);
    const corner = flat(cornerOf());
    expect(corner.backgroundColor).toBe(HEADER_ROW);
    expectLines(corner);
  });

  it("RF-095 E-047: every row of the player column has the same lines", async () => {
    await drawn(E007);
    for (let n = 1; n <= 10; n += 1) expectLines(flat(rowBox(n)));
  });

  it("RF-095 RF-096: a calm grid has no warning colour on any node of the tree, and the walk really sees colours", async () => {
    await drawn(calmGrid());
    const warning = [RED_ROW, LIGHT_RED, LIGHT_RED_BORDER, WARNING_BANNER];
    const seen = new Set<string>();
    const walk = (node: unknown): void => {
      if (typeof node !== "object" || node === null) return;
      if (Array.isArray(node)) return node.forEach(walk);
      const { props, children } = node as {
        props?: { style?: unknown };
        children?: unknown;
      };
      const style = (StyleSheet.flatten(props?.style as never) ?? {}) as Style;
      for (const value of Object.values(style)) {
        if (typeof value === "string") seen.add(value.toLowerCase());
      }
      walk(children);
    };
    walk(screen.toJSON());
    expect(seen.has(ROW_BASE)).toBe(true);
    for (const colour of warning) expect(seen.has(colour)).toBe(false);
  });
});

describe("match grid, overtimes have the same lines (RF-095)", () => {
  it("RF-095: the overtime header cells and cells have the same lines and shading as the periods (6 periods and 2 overtimes)", async () => {
    await drawn(gridWith({ players: 3, overtimeCount: 2 }));
    for (const title of ["PR1", "PR2"]) {
      const box = flat(headerBox(title));
      expect(box.backgroundColor).toBe(HEADER_ROW);
      expectLines(box);
    }
    expect(cellsOf(nameOf(2))).toHaveLength(8);
    for (const cell of cellsOf(nameOf(2))) {
      expectLines(flat(cell));
      expect(backgroundOf(cell)).toBe(ROW_SHADE);
    }
  });
});
