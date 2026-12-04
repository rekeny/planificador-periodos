// T059, changed by T006 of spec 002 (RF-098, RF-099): the light red background of a grid cell (RF-006,
// RF-061, RF-062, RF-072, E-001, E-008). Assumed (named in tests/support/warning-reading.ts): GridCell
// keeps its props and its accessible label and gets one more, `rowBackground: string`; when
// `cell.isLightRed` is true its pressable has `backgroundColor: LIGHT_RED` and the mandatory 2-point
// `LIGHT_RED_BORDER` (from src/ui/theme/warning-colors.ts), whatever the row's background; any other
// cell has the row's background and no such border. The colour comes only from the view flag: the
// component never works out a rule.
import "@/i18n";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import type { ColumnKey } from "@/domain/column";
import type { MatchGrid } from "@/domain/grid";
import type { CellView } from "@/state/match-view-grid";
import { GridCell } from "@/ui/grid/grid-cell";
import { ROW_BASE, ROW_SHADE } from "@/ui/theme/grid-colors";
import {
  LIGHT_RED,
  LIGHT_RED_BORDER,
  RED_ROW,
} from "@/ui/theme/warning-colors";
import { backgroundOf } from "../../../tests/support/warning-reading";
import {
  calmGrid,
  cellViewOf,
  E001,
  E003,
  E008,
  JUAN,
} from "../../../tests/support/warning-views";

async function draw(
  cell: CellView,
  playerName = "Jugador 1",
  rowBackground: string = ROW_BASE,
) {
  await render(
    <GridCell
      cell={cell}
      playerName={playerName}
      rowBackground={rowBackground}
      cellWidth={44}
      rowHeight={44}
      onTapCell={jest.fn()}
      onLongPressCell={jest.fn()}
    />,
  );
  return screen.getByRole("button");
}

const background = async (grid: MatchGrid, key: ColumnKey) => {
  const { cell, playerName } = cellViewOf(grid, JUAN, key);
  const colour = backgroundOf(await draw(cell, playerName));
  await screen.unmount();
  return colour;
};

const border = (node: ReturnType<typeof screen.getByRole>) => {
  const style = StyleSheet.flatten(node.props.style) ?? {};
  return { width: style.borderWidth, colour: style.borderColor };
};

describe("grid cell, light red", () => {
  it.each(["P4", "P5"] as const)(
    "RF-062 E-001: Juan's empty %s is drawn with the light red background",
    async (key) => {
      expect(await background(E001, key)).toBe(LIGHT_RED);
    },
  );

  it.each(["P1", "P3", "P6"] as const)(
    "RF-061 RF-062 E-001: Juan's %s (marked or free) has no light red background",
    async (key) => {
      const colour = await background(E001, key);
      expect(colour).not.toBe(LIGHT_RED);
      expect(colour).not.toBe(RED_ROW);
    },
  );

  it("RF-061: with nothing to warn about no cell has the light red background", async () => {
    const colour = await background(calmGrid(), "P1");
    expect(colour).not.toBe(LIGHT_RED);
    expect(colour).not.toBe(RED_ROW);
  });

  it("RF-006 RF-072 E-008: of an 8-period match with an overtime only P5 and P6 are light red, never P7, P8 or the overtime", async () => {
    for (const key of ["P5", "P6"] as const) {
      expect(await background(E008, key)).toBe(LIGHT_RED);
    }
    for (const key of ["P7", "P8", "OT1"] as const) {
      const colour = await background(E008, key);
      expect(colour).not.toBe(LIGHT_RED);
      expect(colour).not.toBe(RED_ROW);
    }
  });

  it("RF-060: the colour follows the view flag alone, so a flag set on a cell with no warning in its grid is drawn and a cleared one is not", async () => {
    const { cell } = cellViewOf(calmGrid(), JUAN, "P1");
    expect(backgroundOf(await draw({ ...cell, isLightRed: true }))).toBe(
      LIGHT_RED,
    );
    await screen.unmount();
    const light = cellViewOf(E001, JUAN, "P4").cell;
    expect(backgroundOf(await draw({ ...light, isLightRed: false }))).not.toBe(
      LIGHT_RED,
    );
  });

  it("RF-062 RF-043: a light red cell keeps its label and still reports the tap of its own cell", async () => {
    const onTapCell = jest.fn();
    const { cell } = cellViewOf(E001, JUAN, "P4");
    await render(
      <GridCell
        cell={cell}
        playerName="Jugador 1"
        rowBackground={ROW_BASE}
        cellWidth={44}
        rowHeight={44}
        onTapCell={onTapCell}
        onLongPressCell={jest.fn()}
      />,
    );
    const button = screen.getByRole("button", {
      name: "Jugador 1, P4: casilla vacía",
    });
    expect(backgroundOf(button)).toBe(LIGHT_RED);
    await fireEvent.press(button);
    expect(onTapCell).toHaveBeenCalledWith(cell.cell);
  });

  it.each([ROW_BASE, ROW_SHADE, RED_ROW])(
    "RF-099 RF-062: a light red cell has its own fill and the 2-point dark red border whatever the row background (%s)",
    async (rowBackground) => {
      const { cell, playerName } = cellViewOf(E001, JUAN, "P4");
      const button = await draw(cell, playerName, rowBackground);
      expect(backgroundOf(button)).toBe(LIGHT_RED);
      expect(border(button)).toEqual({
        width: 2,
        colour: LIGHT_RED_BORDER,
      });
    },
  );

  it.each([ROW_BASE, ROW_SHADE, RED_ROW])(
    "RF-098 RF-099: a cell that is not light red takes the row background (%s) and has no 2-point dark red border",
    async (rowBackground) => {
      const { cell, playerName } = cellViewOf(E001, JUAN, "P1");
      const button = await draw(cell, playerName, rowBackground);
      expect(backgroundOf(button)).toBe(rowBackground);
      expect(border(button).width).not.toBe(2);
      expect(border(button).colour).not.toBe(LIGHT_RED_BORDER);
    },
  );

  it("RF-098 RF-099: a flagged cell in a red row is light red and not the row's colour, and an unflagged one is the row's", async () => {
    const { cell, playerName } = cellViewOf(E003, JUAN, "P5");
    expect(cell.isLightRed).toBe(true);
    expect(backgroundOf(await draw(cell, playerName, RED_ROW))).toBe(LIGHT_RED);
    await screen.unmount();
    expect(
      backgroundOf(
        await draw({ ...cell, isLightRed: false }, playerName, RED_ROW),
      ),
    ).toBe(RED_ROW);
  });
});
