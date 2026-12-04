// T008 of spec 002 (RF-095, RF-097, E-049, E-050, E-051): the lines and the shading change no size. The
// sizes are those of `gridLayout` for the window (the grid passes no chrome, banners or legend height
// here, and the header row is not measured), the borders sit inside them (no margin or padding is
// added), and every cell is delimited. The lines and the shading themselves are in
// match-grid.lines.test.tsx. Jest has no layout engine: the geometry is checked on a device (T020).
import "@/i18n";
import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { gridLayout } from "@/ui/grid/grid-layout";
import { MatchGrid } from "@/ui/grid/match-grid";
import { GRID_LINE, ROW_BASE, ROW_SHADE } from "@/ui/theme/grid-colors";
import {
  HORIZONTAL,
  scrolls,
  VERTICAL,
} from "../../../tests/support/match-grid-reading";
import { gridWith, viewOf } from "../../../tests/support/match-view-grid";
import { backgroundOf, cellsOf } from "../../../tests/support/warning-reading";
import { restoreWindow, setWindow } from "../../../tests/support/window-size";

type Host = ReturnType<typeof screen.getByText>;
type Style = Record<string, unknown>;

const flat = (node: Host): Style =>
  (StyleSheet.flatten(node.props.style) ?? {}) as Style;
const allCells = (): Host[] =>
  screen.getAllByRole("button", { name: /, (P|PR)\d+: / });

function elementOf(players: number, format: 4 | 6 | 8) {
  return (
    <MatchGrid
      view={viewOf(gridWith({ players, format }))}
      onTapCell={jest.fn()}
      onLongPressCell={jest.fn()}
    />
  );
}

/** What `gridLayout` gives for the window, with the inputs the grid passes when nothing is measured. */
function expectedFor(
  width: number,
  height: number,
  periods: number,
  players: number,
) {
  return gridLayout({
    windowWidth: width,
    windowHeight: height,
    periods,
    overtimes: 0,
    players,
    playerColumnWidth: 100,
    chromeHeight: 0,
    bannersHeight: 0,
    legendHeight: 0,
    headerRowHeight: 0,
  });
}

/** Every cell has the size of the layout, no margin or padding, and a right and a bottom line of 1 point. */
function expectSizedAndDelimited(layout: {
  cellWidth: number;
  rowHeight: number;
}) {
  for (const cell of allCells()) {
    const style = flat(cell);
    expect(style.width).toBe(layout.cellWidth);
    expect(style.height).toBe(layout.rowHeight);
    for (const key of Object.keys(style)) {
      expect(key).not.toMatch(/^(margin|padding)/i);
    }
    expect(Number(style.borderRightWidth ?? style.borderWidth ?? 0)).toBe(1);
    expect(Number(style.borderBottomWidth ?? style.borderWidth ?? 0)).toBe(1);
  }
}

afterEach(async () => restoreWindow());

describe("match grid, the lines keep the sizes", () => {
  it.each([4, 6] as const)(
    "RF-097 RF-095 E-050: on a 375 × 667 phone a %i-period match fits across, with cells of at least 44 points, each delimited",
    async (periods) => {
      await setWindow(375, 667);
      await render(elementOf(10, periods));
      const layout = expectedFor(375, 667, periods, 10);
      expect(layout.cellWidth).toBeGreaterThanOrEqual(44);
      expect(scrolls(HORIZONTAL)).toBe(false);
      expectSizedAndDelimited(layout);
    },
  );

  it.each([
    [1024, 768],
    [768, 1024],
  ])(
    "RF-097 RF-095 E-049: on a %i × %i tablet 8 periods and 12 players fit with no scroll, with the sizes of gridLayout, each delimited",
    async (width, height) => {
      await setWindow(width, height);
      await render(elementOf(12, 8));
      expect(scrolls(HORIZONTAL)).toBe(false);
      expect(scrolls(VERTICAL)).toBe(false);
      expectSizedAndDelimited(expectedFor(width, height, 8, 12));
    },
  );

  it("RF-097 E-051: on a 667 × 375 phone 8 periods and 12 players scroll vertically only, with the sizes of gridLayout", async () => {
    await setWindow(667, 375);
    await render(elementOf(12, 8));
    expect(scrolls(HORIZONTAL)).toBe(false);
    expect(scrolls(VERTICAL)).toBe(true);
    const layout = expectedFor(667, 375, 8, 12);
    for (const cell of allCells()) {
      expect(flat(cell).width).toBe(layout.cellWidth);
      expect(flat(cell).height).toBe(layout.rowHeight);
    }
  });

  it.each([
    [1024, 768],
    [375, 667],
  ])(
    "RF-095 RF-097: at %i × %i the row of the player column and the row of cells have the same height, for each of the 12 players",
    async (width, height) => {
      await setWindow(width, height);
      await render(elementOf(12, 8));
      const { rowHeight } = expectedFor(width, height, 8, 12);
      for (let n = 1; n <= 12; n += 1) {
        let box: Host | null = screen.getByText(`Jugador ${n}`);
        while (box !== null && flat(box).backgroundColor === undefined) {
          box = box.parent;
        }
        expect(flat(box!).height).toBe(rowHeight);
        for (const cell of cellsOf(`Jugador ${n}`)) {
          expect(flat(cell).height).toBe(rowHeight);
        }
      }
    },
  );
});

describe("match grid, the window changes", () => {
  it("RF-095 RF-097: from 768 × 1024 to 1024 × 768 and back, the lines and the shading are the same and the sizes are those of gridLayout", async () => {
    const drawing = () => ({
      shading: Array.from({ length: 12 }, (_, i) => {
        const [cell] = cellsOf(`Jugador ${i + 1}`);
        return backgroundOf(cell!);
      }),
      lines: [
        ...new Set(
          allCells().map((cell) => {
            const style = flat(cell);
            const right = style.borderRightWidth ?? style.borderWidth;
            const bottom = style.borderBottomWidth ?? style.borderWidth;
            const colour = style.borderRightColor ?? style.borderColor;
            return `${String(right)}/${String(bottom)}/${String(colour)}`;
          }),
        ),
      ],
      size: {
        width: flat(allCells()[0]!).width,
        height: flat(allCells()[0]!).height,
      },
    });
    const shading = Array.from({ length: 12 }, (_, i) =>
      i % 2 === 0 ? ROW_BASE : ROW_SHADE,
    );
    await setWindow(768, 1024);
    await render(elementOf(12, 8));
    for (const [width, height] of [
      [768, 1024],
      [1024, 768],
      [768, 1024],
    ] as const) {
      await setWindow(width, height);
      const { cellWidth, rowHeight } = expectedFor(width, height, 8, 12);
      expect(drawing()).toEqual({
        shading,
        lines: [`1/1/${GRID_LINE}`],
        size: { width: cellWidth, height: rowHeight },
      });
    }
  });
});
