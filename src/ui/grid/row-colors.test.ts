// T006 of spec 002 (RF-098, RF-099): the pure colour choices of the grid. Assumed signatures (plan.md,
// "The grid"), in src/ui/grid/row-colors.ts:
//   rowBackground(index: number, isInRed: boolean): string
//   cellStyle(cell: CellView, rowBackground: string): a React Native style, an object or an array
//     (the tests flatten it), with the cell's `backgroundColor` and its borders; no size.
// T008 (RF-095): the rows that are not in red alternate ROW_BASE and ROW_SHADE by their index.
import { StyleSheet } from "react-native";

import type { CellState } from "@/domain/grid";
import type { CellView } from "@/state/match-view-grid";
import { cellStyle, rowBackground } from "@/ui/grid/row-colors";
import { ROW_BASE, ROW_SHADE } from "@/ui/theme/grid-colors";
import {
  LIGHT_RED,
  LIGHT_RED_BORDER,
  RED_ROW,
} from "@/ui/theme/warning-colors";
import { cellViewOf, E001, JUAN } from "../../../tests/support/warning-views";

describe("rowBackground", () => {
  it.each([0, 1, 2, 3, 7, 100])(
    "RF-098: a row in red at index %i is RED_ROW",
    (index) => {
      expect(rowBackground(index, true)).toBe(RED_ROW);
    },
  );

  // T008 S12 (RF-095): the rows that are not in red alternate from the first row, by their index.
  it.each([
    [0, ROW_BASE],
    [1, ROW_SHADE],
    [2, ROW_BASE],
    [3, ROW_SHADE],
    [4, ROW_BASE],
    [5, ROW_SHADE],
    [100, ROW_BASE],
    [101, ROW_SHADE],
  ])(
    "RF-095: a row that is not in red at index %i is %s (even ROW_BASE, odd ROW_SHADE)",
    (index, expected) => {
      expect(rowBackground(index, false)).toBe(expected);
    },
  );

  it.each([0, 1, 2, 3, 4, 5])(
    "RF-098 RF-095: a row in red at index %i is never ROW_BASE or ROW_SHADE, whatever the shading of its index",
    (index) => {
      expect(rowBackground(index, true)).not.toBe(ROW_BASE);
      expect(rowBackground(index, true)).not.toBe(ROW_SHADE);
    },
  );
});

const BASE_CELL: CellView = cellViewOf(E001, JUAN, "P1").cell;
const STATES: readonly CellState[] = ["empty", "starter", "sub"];
const ROWS = [ROW_BASE, ROW_SHADE, RED_ROW];

const styleOf = (state: CellState, isLightRed: boolean, row: string) =>
  StyleSheet.flatten(cellStyle({ ...BASE_CELL, state, isLightRed }, row)) ?? {};

describe("cellStyle", () => {
  it.each(STATES.flatMap((state) => ROWS.map((row) => [state, row] as const)))(
    "RF-098 RF-099: a %s cell that is not light red takes the row background %s and has no 2-point dark red border",
    (state, row) => {
      const style = styleOf(state, false, row);
      expect(style.backgroundColor).toBe(row);
      expect(style.borderWidth).not.toBe(2);
      expect(style.borderColor).not.toBe(LIGHT_RED_BORDER);
    },
  );

  it.each(STATES.flatMap((state) => ROWS.map((row) => [state, row] as const)))(
    "RF-099: a light red cell (%s) in a row of %s has LIGHT_RED, borderWidth 2 and LIGHT_RED_BORDER, never the row's colour",
    (state, row) => {
      const style = styleOf(state, true, row);
      expect(style.backgroundColor).toBe(LIGHT_RED);
      expect(style.borderWidth).toBe(2);
      expect(style.borderColor).toBe(LIGHT_RED_BORDER);
    },
  );

  it("RF-098 RF-099: the flag of the view alone decides: the same cell flips between the row's colour and the light red one", () => {
    expect(styleOf("empty", false, RED_ROW).backgroundColor).toBe(RED_ROW);
    expect(styleOf("empty", true, RED_ROW).backgroundColor).toBe(LIGHT_RED);
    expect(styleOf("empty", false, RED_ROW).backgroundColor).toBe(RED_ROW);
  });

  it("RF-097: the style adds no size, margin or padding, so the cell keeps the size of gridLayout", () => {
    for (const light of [false, true]) {
      const style = styleOf("empty", light, RED_ROW) as Record<string, unknown>;
      for (const key of Object.keys(style)) {
        expect(key).not.toMatch(/^(width|height|margin|padding)/i);
      }
    }
  });
});
