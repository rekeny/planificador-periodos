// T008 of spec 002 (RF-095, RF-096, RF-098, E-047): the alternating shading of the assembled grid, through
// MatchGrid and the real view (buildMatchView). A row's colour is the background of the nearest view at or
// above its name's Text (the player column) and of every cell's pressable, read flattened. The lines are
// in match-grid.lines.test.tsx and the sizes in match-grid.lines.layout.test.tsx.
import "@/i18n";
import { render, screen } from "@testing-library/react-native";
import { assert, asyncProperty, array, boolean, integer } from "fast-check";
import { StyleSheet } from "react-native";

import type { MatchGrid as Grid } from "@/domain/grid";
import type { MatchView } from "@/state/match-view";
import { MatchGrid } from "@/ui/grid/match-grid";
import { HEADER_ROW, ROW_BASE, ROW_SHADE } from "@/ui/theme/grid-colors";
import { LIGHT_RED, RED_ROW } from "@/ui/theme/warning-colors";
import { gridWith, viewOf } from "../../../tests/support/match-view-grid";
import { JUAN, marksIn } from "../../../tests/support/match-view-warnings";
import {
  backgroundOf,
  cellsOf,
  cellsOffGridLines,
  headerMarks,
  lightRedCells,
  redCells,
  redPlayers,
} from "../../../tests/support/warning-reading";
import { E007 } from "../../../tests/support/warning-views";
import { restoreWindow, setWindow } from "../../../tests/support/window-size";

type Host = ReturnType<typeof screen.getByText>;

const flat = (node: Host): Record<string, unknown> =>
  (StyleSheet.flatten(node.props.style) ?? {}) as Record<string, unknown>;

function boxOf(node: Host): Host {
  for (let at: Host | null = node; at !== null; at = at.parent) {
    if (flat(at).backgroundColor !== undefined) return at;
  }
  throw new Error("No view with a background at or above the text");
}

const allCells = (): Host[] =>
  screen.queryAllByRole("button", { name: /, (P|PR)\d+: / });
const headerBox = (title: string): Host => {
  const box = screen.getByText(title).parent;
  if (box === null) throw new Error(`The header ${title} has no view`);
  return box;
};
const nameOf = (n: number) => `Jugador ${n}`;
const rowBox = (n: number): Host => boxOf(screen.getByText(nameOf(n)));
const rowColours = (rows: number): unknown[] =>
  Array.from({ length: rows }, (_, i) => backgroundOf(rowBox(i + 1)));
const shade = (index: number) => (index % 2 === 0 ? ROW_BASE : ROW_SHADE);

async function drawn(source: Grid | MatchView) {
  await setWindow(1024, 768);
  const view = "rows" in source ? source : viewOf(source);
  return render(
    <MatchGrid view={view} onTapCell={jest.fn()} onLongPressCell={jest.fn()} />,
  );
}

afterEach(async () => restoreWindow());

describe("match grid, alternating shading (RF-095)", () => {
  it("RF-095: the rows alternate ROW_BASE, ROW_SHADE from the first, and in each row the player column and every cell share the background", async () => {
    await drawn(E007);
    expect(rowColours(10)).toEqual(
      Array.from({ length: 10 }, (_, i) => shade(i)),
    );
    for (let n = 1; n <= 10; n += 1) {
      const colours = cellsOf(nameOf(n)).map((cell) => backgroundOf(cell));
      expect(colours).toEqual(Array(6).fill(shade(n - 1)));
    }
  });

  it("RF-096 E-047: no cell or row is light red or red, only P5 shows «!»", async () => {
    await drawn(E007);
    expect(lightRedCells()).toEqual([]);
    expect(cellsOffGridLines()).toEqual([]);
    expect(redCells()).toEqual([]);
    expect(redPlayers()).toEqual([]);
    expect(headerMarks()).toEqual({ P5: "!" });
  });

  it("RF-095: one player is one ROW_BASE row", async () => {
    await drawn(gridWith({ players: 1 }));
    expect(rowColours(1)).toEqual([ROW_BASE]);
    expect(cellsOf(nameOf(1)).map((cell) => backgroundOf(cell))).toEqual(
      Array(6).fill(ROW_BASE),
    );
  });

  it("RF-095: with no player there is only the header row, with no error", async () => {
    await drawn(gridWith({ players: 0 }));
    expect(allCells()).toHaveLength(0);
    expect(flat(headerBox("P1")).backgroundColor).toBe(HEADER_ROW);
  });

  it("RF-095: with 13 players the rows alternate to the end, and the 13th is ROW_BASE", async () => {
    await drawn(gridWith({ players: 13 }));
    expect(rowColours(13)).toEqual(
      Array.from({ length: 13 }, (_, i) => shade(i)),
    );
    expect(rowColours(13).at(-1)).toBe(ROW_BASE);
  });
});

const JUAN_RED = ["P1", "P2", "P3", "P4", "P6"] as const;
const SECOND = JUAN + 1;
const grids = (): [Grid, Grid] => [
  gridWith({ players: 10, marks: marksIn(SECOND, [...JUAN_RED]) }),
  gridWith({ players: 10, marks: marksIn(SECOND, ["P1", "P2", "P3", "P6"]) }),
];
const second = () => cellsOf(nameOf(2));
const colourOfCell = (cell: Host) => backgroundOf(cell);

describe("match grid, a row in red and the shading", () => {
  it("RF-098 RF-099 RF-095: a player in the second row is RED_ROW in the column and the cells, and when he stops the row goes back to ROW_SHADE, not to white", async () => {
    const [red, calm] = grids();
    const { rerender } = await drawn(red);
    expect(backgroundOf(rowBox(2))).toBe(RED_ROW);
    expect(second().map(colourOfCell)).toEqual([
      RED_ROW,
      RED_ROW,
      RED_ROW,
      RED_ROW,
      LIGHT_RED,
      RED_ROW,
    ]);
    // T022 (RF-099): the light red cell in the red row has the grid lines, like every cell of the grid.
    expect(cellsOffGridLines()).toEqual([]);
    expect(backgroundOf(rowBox(1))).toBe(ROW_BASE);
    expect(backgroundOf(rowBox(3))).toBe(ROW_BASE);
    await rerender(
      <MatchGrid
        view={viewOf(calm)}
        onTapCell={jest.fn()}
        onLongPressCell={jest.fn()}
      />,
    );
    expect(backgroundOf(rowBox(2))).toBe(ROW_SHADE);
    expect(second().map(colourOfCell)).toEqual([
      ROW_SHADE,
      ROW_SHADE,
      ROW_SHADE,
      LIGHT_RED,
      LIGHT_RED,
      ROW_SHADE,
    ]);
    // T022 (RF-099): the two light red cells of the grey row have the grid lines and no border of their own.
    expect(lightRedCells()).toHaveLength(2);
    expect(cellsOffGridLines()).toEqual([]);
  });
});

describe("match grid, shading with any rows in red", () => {
  it("RF-095 RF-098: for any players and any rows in red, a row reads as one colour, red rows are RED_ROW, and neighbours that are not red differ", async () => {
    await setWindow(1024, 768);
    await assert(
      asyncProperty(
        integer({ min: 1, max: 13 }),
        array(boolean(), { minLength: 13, maxLength: 13 }),
        async (players, flags) => {
          const base = viewOf(gridWith({ players }));
          const view: MatchView = {
            ...base,
            rows: base.rows.map((row, i) => ({ ...row, isInRed: flags[i]! })),
          };
          const { unmount } = await render(
            <MatchGrid
              view={view}
              onTapCell={jest.fn()}
              onLongPressCell={jest.fn()}
            />,
          );
          const colours = rowColours(players);
          colours.forEach((colour, i) => {
            expect(colour).toBe(flags[i] ? RED_ROW : shade(i));
            for (const cell of cellsOf(nameOf(i + 1))) {
              expect(backgroundOf(cell)).toBe(colour);
            }
            if (i > 0 && !flags[i] && !flags[i - 1]) {
              expect(colour).not.toBe(colours[i - 1]);
            }
          });
          await unmount();
        },
      ),
      { numRuns: 25 },
    );
  });
});
