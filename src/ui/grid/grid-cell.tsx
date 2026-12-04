import { useRef } from "react";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  GestureDetector,
  useLongPressGesture,
} from "react-native-gesture-handler";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Cell } from "@/domain/grid";
import type { CellView } from "@/state/match-view-grid";
import { GRID_TEXT } from "@/ui/theme/grid-colors";
import { useColumnTitle } from "./column-header";
import { cellStyle } from "./row-colors";

export interface GridCellProps {
  readonly cell: CellView;
  readonly playerName: string;
  readonly cellWidth: number;
  readonly rowHeight: number;
  readonly rowBackground: string;
  readonly onTapCell: (cell: Cell) => void;
  readonly onLongPressCell: (cell: Cell) => void;
  // While locked a tap or a long press only reaches `onLockedPress` (RF-103).
  readonly locked?: boolean;
  readonly onLockedPress?: () => void;
}

// The basketball mark itself, not a user text: it is the same in every language.
const MARK = "X";

/** One cell in one of three states; the accessible label always matches what is drawn (RF-043). */
export function GridCell({
  cell,
  playerName,
  cellWidth,
  rowHeight,
  rowBackground,
  onTapCell,
  onLongPressCell,
  locked,
  onLockedPress,
}: GridCellProps): ReactElement {
  const { t } = useTranslation();
  const period = useColumnTitle(cell.cell.column);
  // The release that ends a long press still reaches `onPress`: the flag, reset when a finger goes
  // down, makes that tap not count (RF-052). The callback runs on the JavaScript thread, no worklet.
  const longPressed = useRef(false);
  const longPress = useLongPressGesture({
    testID: `cell-long-press:${cell.key}`,
    runOnJS: true,
    onActivate: () => {
      longPressed.current = true;
      // Consumed on every cell so the release is never a tap; only a marked cell has a menu (RF-052).
      if (locked === true) onLockedPress?.();
      else if (cell.state !== "empty") onLongPressCell(cell.cell);
    },
  });
  return (
    <GestureDetector gesture={longPress}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: locked === true }}
        accessibilityLabel={t(`grid.cell.${cell.state}`, {
          name: playerName,
          period,
        })}
        onPressIn={() => {
          longPressed.current = false;
        }}
        onPress={() => {
          if (longPressed.current) return;
          if (locked === true) onLockedPress?.();
          else onTapCell(cell.cell);
        }}
        style={[
          styles.cell,
          { width: cellWidth, height: rowHeight },
          cellStyle(cell, rowBackground),
        ]}
      >
        {cell.state === "empty" ? null : (
          <View style={cell.state === "sub" ? styles.circle : undefined}>
            <Text style={styles.mark}>{MARK}</Text>
          </View>
        )}
      </Pressable>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  cell: { alignItems: "center", justifyContent: "center" },
  circle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: GRID_TEXT,
    alignItems: "center",
    justifyContent: "center",
  },
  mark: { fontSize: 20, fontWeight: "700", color: GRID_TEXT },
});
