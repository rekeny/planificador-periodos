// Helpers of the clear-grid tests of the match session (T010). This file holds no test calls. It adds
// to match-session-marks.ts without changing it. Expected API of the session store, on top of the
// earlier ones: clearGrid(): SaveResult (synchronous), and the view field `canClearGrid: boolean`.
// "Nothing read, nothing written" is checked with spies on the two repository functions the commit of
// a mark change uses (listPlayers and saveCellChanges); the failures use real SQLite triggers.
import { sql } from "drizzle-orm";
import * as gridRepository from "@/data/grid-repository";
import { loadGridRecords } from "@/data/grid-repository";
import type { AppDatabase } from "@/data/database-types";
import * as playerRepository from "@/data/player-repository";
import type { MatchSessionStore } from "./match-session-fixtures";

/** Spies on the repository reads and writes of a mark change. Restore them with jest.restoreAllMocks(). */
export function repositorySpies() {
  return {
    reads: jest.spyOn(playerRepository, "listPlayers"),
    writes: jest.spyOn(gridRepository, "saveCellChanges"),
  };
}
export type RepositorySpies = ReturnType<typeof repositorySpies>;

export function expectNoRepositoryCall({ reads, writes }: RepositorySpies) {
  expect(reads).not.toHaveBeenCalled();
  expect(writes).not.toHaveBeenCalled();
}

/**
 * The published grid and view of a store after a clear (RF-089, RF-091): no mark, every counter at
 * 0 played and as many rested as columns, nobody in red, no light red cell, no «≠», no row with
 * marks, and a legend with only the incomplete periods. `warnings` is the one of the empty grid.
 */
export function expectClearedGrid(store: MatchSessionStore): void {
  const { grid, view, warnings } = store.getState();
  expect(grid?.marks).toEqual({});
  expect(view?.canClearGrid).toBe(false);
  expect(view?.legend).toEqual(["incompletePeriod"]);
  expect(warnings?.playersInRed.size).toBe(0);
  expect(warnings?.lightRedCells.size).toBe(0);
  expect(view?.columns.map((c) => c.headerMark)).not.toContain("inconsistent");
  for (const row of view?.rows ?? []) {
    expect(row.cells.map((c) => c.state)).toEqual(
      Array(view?.columns.length).fill("empty"),
    );
    expect(row.cells.some((c) => c.isLightRed)).toBe(false);
    expect(row.counter).toEqual({
      played: 0,
      rested: view?.columns.length,
    });
    expect(row.isInRed).toBe(false);
    expect(row.hasMarks).toBe(false);
  }
}

/** The keys of the columns that show «!» in the published view. */
export function incompleteColumns(store: MatchSessionStore): string[] {
  return (store.getState().view?.columns ?? [])
    .filter((c) => c.headerMark === "incomplete")
    .map((c) => c.key);
}

/** The match row and its call-up entries as the database holds them, without the marks. */
export function matchAndCallUp(db: AppDatabase, matchId: number) {
  const records = loadGridRecords(db, matchId);
  return { match: records?.match, entries: records?.entries };
}

/** Deleting that one mark of a period fails from now on, so a clear fails part of the way (RF-092). */
export function failDeleteOfMark(
  db: AppDatabase,
  entryId: number,
  periodNumber: number,
): void {
  db.run(
    sql.raw(
      `CREATE TRIGGER fail_one_mark_delete BEFORE DELETE ON marks ` +
        `WHEN old.call_up_entry_id = ${entryId} AND old.column_kind = 'period' ` +
        `AND old.column_number = ${periodNumber} ` +
        `BEGIN SELECT RAISE(ABORT, 'disk full'); END`,
    ),
  );
}
