import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";

import type { Cell } from "@/domain/grid";
import type { MatchView } from "@/state/match-view";
import { ColumnHeader } from "./column-header";
import { GridCell } from "./grid-cell";
import type { ViewportLayout } from "./grid-layout";
import { GRID_TEXT, HEADER_ROW } from "@/ui/theme/grid-colors";
import { GRID_LINES, rowBackground } from "./row-colors";

const HEADER_HEIGHT = 44;

/**
 * The space above the player column: as tall as the header row, so the rows of both sides line up.
 * While locked it says «Pantalla bloqueada». The corner scrolls with the grid, so it can be out of
 * sight: the «Desbloquear» control in the header or the toolbar is what always shows the locked
 * state (P-10).
 */
export function GridCorner({
  height,
  locked,
}: {
  readonly height: number;
  readonly locked: boolean;
}): ReactElement {
  const { t } = useTranslation();
  return (
    <View style={[styles.corner, GRID_LINES, { height }]}>
      {locked ? (
        <Text numberOfLines={2} style={styles.lockedText}>
          {t("grid.locked")}
        </Text>
      ) : null}
    </View>
  );
}

export function Rows({
  view,
  layout,
  onTapCell,
  onLongPressCell,
  locked,
  onLockedPress,
}: {
  readonly view: MatchView;
  readonly layout: ViewportLayout;
  readonly onTapCell: (cell: Cell) => void;
  readonly onLongPressCell: (cell: Cell) => void;
  readonly locked?: boolean;
  readonly onLockedPress?: () => void;
}): ReactElement {
  return (
    <>
      {view.rows.map((row, index) => (
        <View key={row.entryId} style={styles.line}>
          {row.cells.map((cell) => (
            <GridCell
              key={cell.key}
              cell={cell}
              playerName={row.name}
              cellWidth={layout.cellWidth}
              rowHeight={layout.rowHeight}
              rowBackground={rowBackground(index, row.isInRed)}
              onTapCell={onTapCell}
              onLongPressCell={onLongPressCell}
              locked={locked}
              onLockedPress={onLockedPress}
            />
          ))}
        </View>
      ))}
    </>
  );
}

export function HeaderRow({
  view,
  cellWidth,
  onMeasured,
}: {
  readonly view: MatchView;
  readonly cellWidth: number;
  readonly onMeasured: (height: number) => void;
}): ReactElement {
  return (
    <View
      testID="grid-header-row"
      style={styles.line}
      onLayout={(event) => onMeasured(event.nativeEvent.layout.height)}
    >
      {view.columns.map((column) => (
        <ColumnHeader
          key={column.key}
          column={column}
          cellWidth={cellWidth}
          height={HEADER_HEIGHT}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: "row" },
  corner: { backgroundColor: HEADER_ROW, justifyContent: "center" },
  lockedText: {
    fontSize: 12,
    fontWeight: "bold",
    color: GRID_TEXT,
    textAlign: "center",
    paddingHorizontal: 4,
  },
});
