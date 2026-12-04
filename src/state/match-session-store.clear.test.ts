// T010: clearGrid empties every mark of the open match at once and saves it as one change (RF-089,
// RF-091, RF-093, RF-094, E-034, E-035, E-036, E-037, E-042). The store is real, on a real in-memory
// database; spies on the repositories only count calls. Rows are positions of the call-up. The failures
// are in match-session-store.clear.failures.test.ts, the undo sequences in .clear.sequences.test.ts and
// the pending questions in match-session-store.questions.blocked.clear.test.ts.
import { createMatch, updateMatchDetails } from "@/data/match-repository";
import { loadGridRecords } from "@/data/grid-repository";
import { entryOf, matchValues } from "../../tests/data/match-fixtures";
import {
  expectClearedGrid,
  expectNoRepositoryCall,
  incompleteColumns,
  matchAndCallUp,
  repositorySpies,
} from "../../tests/support/match-session-clear";
import { writeMark } from "../../tests/support/match-session-fixtures";
import {
  allowMarkWrites,
  cellAt,
  failMarkWrites,
  fillColumn,
  openedSession,
  savedMarks,
  savedOvertimes,
  snapshotOf,
  type SeedMark,
} from "../../tests/support/match-session-marks";
import { reopened } from "../../tests/support/match-session-questions";

const SAVED = { kind: "saved" };
const UNCHANGED = { kind: "unchanged" };

afterEach(() => jest.restoreAllMocks());

/** P1 to P5 with 5 X each (rows 0 to 4), P6 with 4 X (rows 5 to 8) and a circled X (row 9). */
const BUSY_MATCH: readonly SeedMark[] = [
  ...(["P1", "P2", "P3", "P4", "P5"] as const).flatMap((key) =>
    fillColumn(key, [0, 1, 2, 3, 4]),
  ),
  ...fillColumn("P6", [5, 6, 7, 8]),
  ...fillColumn("P6", [9], "sub"),
];

describe("match session, clearGrid: the grid after it", () => {
  it("RF-089 RF-091 E-034: 5 X in P1 to P5 and a circled X in P6 are all cleared: empty cells, every counter at J 0, P1 to P5 incomplete and no breach left", () => {
    const { store, db, matchId } = openedSession(10, BUSY_MATCH);
    // The precondition: the marks are there and the grid shows breaches.
    expect(savedMarks(db, matchId)).toHaveLength(30);
    expect(store.getState().view?.canClearGrid).toBe(true);
    expect(store.getState().view?.rows[0]?.isInRed).toBe(true);
    expect(store.getState().clearGrid()).toEqual(SAVED);
    expectClearedGrid(store);
    expect(incompleteColumns(store)).toEqual(["P1", "P2", "P3", "P4", "P5"]);
    expect(store.getState().view?.ruleImpossible).toBe(false);
    expect(savedMarks(db, matchId)).toEqual([]);
    expect(store.getState().saveFailed).toBe(false);
    expect(store.getState().pending).toBeNull();
    expect(store.getState().history).toHaveLength(1);
    // A new store on the same database (the app closed and opened) reads the same grid and view.
    const fresh = reopened(db, matchId).getState();
    expect(fresh.grid).toEqual(store.getState().grid);
    expect(fresh.view).toEqual({ ...store.getState().view, canUndo: false });
  });

  it("RF-089 RF-091: the players are read first and every emptied cell is written in one single call", () => {
    const { store } = openedSession(10, BUSY_MATCH);
    const spies = repositorySpies();
    store.getState().clearGrid();
    expect(spies.reads).toHaveBeenCalledTimes(1);
    expect(spies.writes).toHaveBeenCalledTimes(1);
    const reading = spies.reads.mock.invocationCallOrder[0] ?? Infinity;
    const writing = spies.writes.mock.invocationCallOrder[0] ?? -1;
    expect(reading).toBeLessThan(writing);
    const changes = spies.writes.mock.calls[0]?.[2] ?? [];
    expect(changes).toHaveLength(30);
    expect(changes.every((change) => change.state === "empty")).toBe(true);
  });

  it("RF-089 E-035: two overtimes with marks keep both overtime columns, empty, in the view and in the database", () => {
    const { store, db, matchId } = openedSession(
      8,
      [...fillColumn("OT1", [0, 1]), ...fillColumn("OT2", [2], "sub")],
      { overtimeCount: 2 },
    );
    expect(store.getState().clearGrid()).toEqual(SAVED);
    expect(store.getState().grid?.overtimeCount).toBe(2);
    expect(store.getState().view?.columns.map((c) => c.key)).toEqual([
      "P1",
      "P2",
      "P3",
      "P4",
      "P5",
      "P6",
      "OT1",
      "OT2",
    ]);
    expectClearedGrid(store);
    expect(savedOvertimes(db, matchId)).toBe(2);
    expect(savedMarks(db, matchId)).toEqual([]);
  });

  it("RF-091 E-037: 13 players with an X each for two of them in P1: after the clear the call-up range warning and the rule-impossible warning are still there, and P1 to P5 are incomplete", () => {
    const { store } = openedSession(13, fillColumn("P1", [0, 1]));
    store.getState().clearGrid();
    expectClearedGrid(store);
    expect(store.getState().view?.callUpRange).toEqual({
      format: 6,
      min: 9,
      max: 12,
      count: 13,
    });
    expect(store.getState().view?.ruleImpossible).toBe(true);
    expect(incompleteColumns(store)).toEqual(["P1", "P2", "P3", "P4", "P5"]);
  });

  it("RF-091 E-036: a player in red with a light red cell in P5 and a rule-impossible call-up has nothing of it left after the clear", () => {
    const { store } = openedSession(
      10,
      (["P1", "P2", "P3", "P4"] as const).flatMap((key) =>
        fillColumn(key, [0]),
      ),
    );
    // The precondition: row 0 (Juan) played P1 to P4, so he is in red and P5 is light red for him.
    const before = store.getState().view;
    expect(before?.rows[0]?.isInRed).toBe(true);
    expect(before?.rows[0]?.cells[4]?.isLightRed).toBe(true);
    expect(before?.ruleImpossible).toBe(true);
    store.getState().clearGrid();
    expectClearedGrid(store);
    expect(store.getState().view?.ruleImpossible).toBe(false);
    expect(incompleteColumns(store)).toEqual(["P1", "P2", "P3", "P4", "P5"]);
  });
});

describe("match session, clearGrid: when there is nothing to clear", () => {
  it.each([false, true])(
    "RF-094 E-042: with no mark clearGrid is unchanged, reads and writes nothing, adds no undo entry and keeps saveFailed (it was %s)",
    (failedBefore) => {
      const { store, db, matchId, entryIds } = openedSession(8);
      if (failedBefore) {
        failMarkWrites(db, "INSERT");
        store.getState().tapCell(cellAt(entryIds[0] ?? 0, "P1"));
        allowMarkWrites(db, "INSERT");
      }
      expect(store.getState().saveFailed).toBe(failedBefore);
      const before = snapshotOf(store, db, matchId);
      const spies = repositorySpies();
      expect(store.getState().clearGrid()).toEqual(UNCHANGED);
      expectNoRepositoryCall(spies);
      expect(snapshotOf(store, db, matchId)).toEqual(before);
      expect(store.getState().saveFailed).toBe(failedBefore);
    },
  );

  it("RF-094: overtimes with no mark are not a reason to clear: unchanged, and the overtimes stay", () => {
    const { store, db, matchId } = openedSession(8, [], { overtimeCount: 2 });
    const spies = repositorySpies();
    expect(store.getState().clearGrid()).toEqual(UNCHANGED);
    expectNoRepositoryCall(spies);
    expect(savedOvertimes(db, matchId)).toBe(2);
    expect(store.getState().history).toEqual([]);
  });

  it("RF-094: canClearGrid is false with no mark and true after a tap", () => {
    const { store, entryIds } = openedSession(8, [], { overtimeCount: 1 });
    expect(store.getState().view?.canClearGrid).toBe(false);
    store.getState().tapCell(cellAt(entryIds[0] ?? 0, "P1"));
    expect(store.getState().view?.canClearGrid).toBe(true);
  });

  it("RF-094: a single circled X in an overtime is a mark: the clear saves it as one new entry, canClearGrid goes false and undo makes it true again", () => {
    const { store, db, matchId } = openedSession(
      8,
      fillColumn("OT1", [3], "sub"),
      { overtimeCount: 1 },
    );
    expect(store.getState().view?.canClearGrid).toBe(true);
    expect(store.getState().history).toEqual([]);
    expect(store.getState().clearGrid()).toEqual(SAVED);
    expect(store.getState().history).toHaveLength(1);
    expect(store.getState().view?.canClearGrid).toBe(false);
    expect(savedMarks(db, matchId)).toEqual([]);
    expect(store.getState().undo()).toEqual(SAVED);
    expect(store.getState().view?.canClearGrid).toBe(true);
    expect(savedMarks(db, matchId)).toHaveLength(1);
  });
});

describe("match session, clearGrid: what it leaves alone", () => {
  it("RF-089 RF-091: the date, time, names, scores, notes, format, overtimes and call-up of the match are equal in the database before and after", () => {
    const { store, db, matchId } = openedSession(
      9,
      [...fillColumn("P1", [0, 1, 2]), ...fillColumn("OT1", [3])],
      { format: 8, overtimeCount: 1 },
    );
    updateMatchDetails(db, matchId, {
      date: "2026-12-05",
      time: "10:30",
      homeName: "Local",
      awayName: "Visitante",
      homeScore: 41,
      awayScore: 38,
      notes: "Prórroga reñida",
    });
    store.getState().openMatch(matchId);
    const before = matchAndCallUp(db, matchId);
    expect(before.match?.format).toBe(8);
    expect(store.getState().clearGrid()).toEqual(SAVED);
    expect(matchAndCallUp(db, matchId)).toEqual(before);
    expect(store.getState().grid?.format).toBe(8);
    expect(store.getState().grid?.callUp).toHaveLength(9);
  });

  it("RF-089: clearing one match leaves the marks of another match of the same team untouched", () => {
    const { store, db, matchId, teamId, players } = openedSession(
      8,
      fillColumn("P1", [0, 1, 2]),
    );
    const other = createMatch(
      db,
      matchValues(teamId, { date: "2026-12-12" }),
      players.map(entryOf),
    );
    const otherEntries = loadGridRecords(db, other.id)?.entries ?? [];
    for (const [row, number] of [
      [0, 1],
      [1, 2],
    ] as const) {
      writeMark(db, otherEntries[row]?.id ?? 0, "P", number, "starter");
    }
    const otherBefore = savedMarks(db, other.id);
    expect(otherBefore).toHaveLength(2);
    expect(store.getState().clearGrid()).toEqual(SAVED);
    expect(savedMarks(db, matchId)).toEqual([]);
    expect(savedMarks(db, other.id)).toEqual(otherBefore);
    const second = reopened(db, other.id).getState();
    expect(second.view?.canClearGrid).toBe(true);
    expect(second.grid?.marks).toHaveProperty([`${otherEntries[0]?.id}:P1`]);
  });
});
