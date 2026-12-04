// T010: clearGrid in sequences with taps, undo, overtimes and closing the match (RF-055, RF-086,
// RF-091, RF-093, E-040, E-041). One clear is one undo entry that holds every previous mark, so one
// undo brings them all back. The store is real, on a real in-memory database; a new store on the
// same database stands for the app closed and opened.
import { starterCount, type MatchGrid } from "@/domain/grid";
import {
  cellAt,
  fillColumn,
  openedSession,
  savedGrid,
  savedMarks,
  savedOvertimes,
} from "../../tests/support/match-session-marks";
import { reopened } from "../../tests/support/match-session-questions";

const SAVED = { kind: "saved" };

function marksOf(grid: MatchGrid | null): string[] {
  return Object.entries(grid?.marks ?? {})
    .map(([key, mark]) => `${key}=${mark}`)
    .sort();
}

describe("match session, clearGrid and undo", () => {
  it("RF-055 RF-093: P1 with 5 X, clear, a tap on P1, undo the tap, undo the clear: P1 has exactly its 5 X again", () => {
    const { store, db, matchId, entryIds } = openedSession(
      8,
      fillColumn("P1", [0, 1, 2, 3, 4]),
    );
    const before = marksOf(store.getState().grid);
    expect(store.getState().clearGrid()).toEqual(SAVED);
    expect(store.getState().tapCell(cellAt(entryIds[0] ?? 0, "P1"))).toEqual(
      SAVED,
    );
    expect(marksOf(store.getState().grid)).toEqual([
      `${entryIds[0]}:P1=starter`,
    ]);
    expect(store.getState().undo()).toEqual(SAVED);
    expect(store.getState().grid?.marks).toEqual({});
    expect(store.getState().undo()).toEqual(SAVED);
    const grid = store.getState().grid;
    expect(grid && starterCount(grid, { kind: "period", number: 1 })).toBe(5);
    expect(marksOf(grid)).toEqual(before);
    expect(savedMarks(db, matchId)).toHaveLength(5);
    expect(store.getState().history).toEqual([]);
  });

  it("RF-093 E-041: two taps, a clear and one undo bring both marks back in memory and on disk, and a second undo takes the last tap back", () => {
    const { store, db, matchId, entryIds } = openedSession(8);
    const [ana, bea] = [entryIds[0] ?? 0, entryIds[1] ?? 0];
    store.getState().tapCell(cellAt(ana, "P1"));
    store.getState().tapCell(cellAt(bea, "P6"));
    const both = marksOf(store.getState().grid);
    expect(both).toHaveLength(2);
    store.getState().clearGrid();
    expect(store.getState().history).toHaveLength(3);
    expect(store.getState().undo()).toEqual(SAVED);
    expect(marksOf(store.getState().grid)).toEqual(both);
    expect(store.getState().history).toHaveLength(2);
    expect(savedMarks(db, matchId)).toEqual([
      `${ana}:P1=starter`,
      `${bea}:P6=starter`,
    ]);
    expect(reopened(db, matchId).getState().grid).toEqual(
      store.getState().grid,
    );
    expect(store.getState().undo()).toEqual(SAVED);
    expect(savedMarks(db, matchId)).toEqual([`${ana}:P1=starter`]);
  });

  it("RF-093: mark A, clear, mark B, clear, then undo four times: B alone, then nothing, then A alone, then the grid before A", () => {
    const { store, db, matchId, entryIds } = openedSession(8);
    const [ana, bea] = [entryIds[0] ?? 0, entryIds[1] ?? 0];
    store.getState().tapCell(cellAt(ana, "P1"));
    store.getState().clearGrid();
    store.getState().tapCell(cellAt(bea, "P2"));
    store.getState().clearGrid();
    expect(store.getState().history).toHaveLength(4);
    const undone: string[][] = [];
    for (let times = 0; times < 4; times += 1) {
      expect(store.getState().undo()).toEqual(SAVED);
      undone.push(marksOf(store.getState().grid));
      expect(savedMarks(db, matchId)).toEqual(undone[times]);
    }
    expect(undone).toEqual([
      [`${bea}:P2=starter`],
      [],
      [`${ana}:P1=starter`],
      [],
    ]);
    expect(store.getState().undo()).toEqual({ kind: "unchanged" });
  });

  it("RF-093 RF-086: clear, remove the last overtime, undo: the marks of the removed overtime are skipped and the rest come back", () => {
    const { store, db, matchId, entryIds } = openedSession(
      8,
      [...fillColumn("P1", [0, 1]), ...fillColumn("OT1", [2])],
      { overtimeCount: 1 },
    );
    expect(store.getState().clearGrid()).toEqual(SAVED);
    expect(store.getState().removeLastOvertime()).toEqual(SAVED);
    expect(store.getState().grid?.overtimeCount).toBe(0);
    expect(store.getState().undo()).toEqual(SAVED);
    expect(marksOf(store.getState().grid)).toEqual([
      `${entryIds[0]}:P1=starter`,
      `${entryIds[1]}:P1=starter`,
    ]);
    expect(savedMarks(db, matchId)).toEqual([
      `${entryIds[0]}:P1=starter`,
      `${entryIds[1]}:P1=starter`,
    ]);
    expect(savedOvertimes(db, matchId)).toBe(0);
    expect(store.getState().history).toEqual([]);
    expect(savedGrid(db, matchId)).toEqual(store.getState().grid);
  });
});

describe("match session, clearGrid and closing the match", () => {
  it("RF-091 E-040: clear, close, open: the grid is empty, the history is empty and nothing can be cleared; a new store reads the same and has nothing to undo", () => {
    const { store, db, matchId } = openedSession(
      8,
      fillColumn("P1", [0, 1, 2]),
    );
    store.getState().clearGrid();
    store.getState().closeMatch();
    store.getState().openMatch(matchId);
    expect(store.getState().grid?.marks).toEqual({});
    expect(store.getState().history).toEqual([]);
    expect(store.getState().view?.canClearGrid).toBe(false);
    expect(store.getState().view?.canUndo).toBe(false);
    const fresh = reopened(db, matchId);
    expect(fresh.getState().grid).toEqual(store.getState().grid);
    expect(fresh.getState().view).toEqual(store.getState().view);
    expect(fresh.getState().undo()).toEqual({ kind: "unchanged" });
    expect(fresh.getState().clearGrid()).toEqual({ kind: "unchanged" });
  });
});
