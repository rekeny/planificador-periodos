import type { StyleProp, ViewStyle } from "react-native";

import type { CellView } from "@/state/match-view-grid";
import { GRID_LINE, ROW_BASE, ROW_SHADE } from "@/ui/theme/grid-colors";
import {
  LIGHT_RED,
  LIGHT_RED_BORDER,
  RED_ROW,
} from "@/ui/theme/warning-colors";

/** The background of a row: red when it is in red (RF-098), else base and shade alternate from the first row (RF-095). */
export function rowBackground(index: number, isInRed: boolean): string {
  if (isInRed) return RED_ROW;
  return index % 2 === 0 ? ROW_BASE : ROW_SHADE;
}

/** The 1-point line on the right and bottom edges of a cell, player row or header cell; borders sit inside the size (RF-095). */
export const GRID_LINES: ViewStyle = {
  borderRightWidth: 1,
  borderBottomWidth: 1,
  borderTopWidth: 0,
  borderLeftWidth: 0,
  borderColor: GRID_LINE,
};

/** The colours of a cell: the row's, or the light red fill with its mandatory 2-point border (RF-099). No size. */
export function cellStyle(
  cell: CellView,
  rowBackgroundColor: string,
): StyleProp<ViewStyle> {
  return cell.isLightRed
    ? {
        backgroundColor: LIGHT_RED,
        borderWidth: 2,
        borderColor: LIGHT_RED_BORDER,
      }
    : { backgroundColor: rowBackgroundColor, ...GRID_LINES };
}
