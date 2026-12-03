import type { StyleProp, ViewStyle } from "react-native";

import type { CellView } from "@/state/match-view-grid";
import { ROW_BASE } from "@/ui/theme/grid-colors";
import {
  LIGHT_RED,
  LIGHT_RED_BORDER,
  RED_ROW,
} from "@/ui/theme/warning-colors";

/** The background of a row: red when it is in red (RF-098), else the base colour (T008 shades the odd rows). */
export function rowBackground(_index: number, isInRed: boolean): string {
  return isInRed ? RED_ROW : ROW_BASE;
}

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
    : { backgroundColor: rowBackgroundColor };
}
