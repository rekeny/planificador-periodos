// Clearing the whole grid at once (RF-089, RF-093, RF-094).
import { cellState, type MatchGrid } from "@/domain/grid";
import { gridColumns } from "@/domain/column";

// The same grid with no mark; format, overtimes and call-up stay as they are.
export function clearMarks(grid: MatchGrid): MatchGrid {
  return { ...grid, marks: {} };
}

// True when some cell that exists holds an X or a circled X.
export function hasAnyMark(grid: MatchGrid): boolean {
  const columns = gridColumns(grid.format, grid.overtimeCount);
  return grid.callUp.some((entry) =>
    columns.some(
      (column) => cellState(grid, { entryId: entry.id, column }) !== "empty",
    ),
  );
}
