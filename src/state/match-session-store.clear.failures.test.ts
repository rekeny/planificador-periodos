// T010: a clear that cannot be saved (RF-091, RF-092, RF-082, E-039). The write fails through a real
// SQLite trigger on the marks table and the read through a table renamed away, so no repository is
// mocked; a spy only shows that nothing was written when the read already failed. A failed clear leaves
// the grid, warnings, view, history and database as they were and sets saveFailed (rule 2 of tasks.md).
import { breakReads } from "../../tests/support/match-session-fixtures";
import {
  failDeleteOfMark,
  repositorySpies,
} from "../../tests/support/match-session-clear";
import {
  allowMarkWrites,
  cellAt,
  failMarkWrites,
  openedSession,
  savedMarks,
  snapshotOf,
} from "../../tests/support/match-session-marks";
import { reopened } from "../../tests/support/match-session-questions";

const FAILED = { kind: "saveFailed" };

afterEach(() => jest.restoreAllMocks());

/** 8 players and three taps on P1 (Ana, Bea, Carla), so there are three marks and three undo entries. */
function threeXInP1() {
  const session = openedSession(8);
  for (const row of [0, 1, 2]) {
    session.store.getState().tapCell(cellAt(session.entryIds[row] ?? 0, "P1"));
  }
  expect(savedMarks(session.db, session.matchId)).toHaveLength(3);
  expect(session.store.getState().history).toHaveLength(3);
  return session;
}

/** What a failed clear must leave alone, and that a new store on the same database agrees. */
function expectNothingChanged(
  session: ReturnType<typeof threeXInP1>,
  before: ReturnType<typeof snapshotOf>,
  canReopen = true, // false when the players cannot be read, so a new store cannot open the match
) {
  const { store, db, matchId } = session;
  expect(snapshotOf(store, db, matchId)).toEqual(before);
  expect(store.getState().history).toHaveLength(3);
  expect(store.getState().pending).toBeNull();
  expect(store.getState().saveFailed).toBe(true);
  if (canReopen) {
    expect(reopened(db, matchId).getState().grid).toEqual(before.grid);
  }
}

describe("match session, a clear that cannot be saved", () => {
  it("RF-092 E-039: when the write fails the three X of P1 stay in memory and on disk, no undo entry is pushed, saveFailed is set and undo still reverts the third X", () => {
    const session = threeXInP1();
    const { store, db, matchId, entryIds } = session;
    const before = snapshotOf(store, db, matchId);
    failMarkWrites(db, "DELETE");
    expect(store.getState().clearGrid()).toEqual(FAILED);
    expectNothingChanged(session, before);
    expect(store.getState().view?.canClearGrid).toBe(true);
    expect(store.getState().view?.canUndo).toBe(true);
    // The history was not touched: undo still takes back the last tap.
    allowMarkWrites(db, "DELETE");
    expect(store.getState().undo()).toEqual({ kind: "saved" });
    const marks = store.getState().grid?.marks;
    expect(marks?.[`${entryIds[2] ?? 0}:P1`]).toBeUndefined();
    expect(marks?.[`${entryIds[1] ?? 0}:P1`]).toBe("starter");
    expect(savedMarks(db, matchId)).toHaveLength(2);
  });

  it("RF-092 RF-082: a write that fails on the last mark leaves every mark on disk, because all the cells are written in one transaction", () => {
    const session = threeXInP1();
    const { store, db, matchId, entryIds } = session;
    const before = snapshotOf(store, db, matchId);
    // The third X is the last one deleted: the first two deletes already ran when it fails.
    failDeleteOfMark(db, entryIds[2] ?? 0, 1);
    expect(store.getState().clearGrid()).toEqual(FAILED);
    expect(savedMarks(db, matchId)).toHaveLength(3);
    expectNothingChanged(session, before);
  });

  it("RF-092 (rule 2 of tasks.md): when listPlayers, read before the write, throws, nothing is written, nothing changes and saveFailed is set", () => {
    const session = threeXInP1();
    const { store, db, matchId } = session;
    const before = snapshotOf(store, db, matchId);
    breakReads(db, "players");
    const spies = repositorySpies();
    expect(store.getState().clearGrid()).toEqual(FAILED);
    expect(spies.writes).not.toHaveBeenCalled();
    expectNothingChanged(session, before, false);
  });

  it("RF-091 RF-092: a failed clear and then a clear that works: saveFailed is true after the first and false after the second, and the history has one more entry", () => {
    const { store, db, matchId, entryIds } = openedSession(8);
    store.getState().tapCell(cellAt(entryIds[0] ?? 0, "P1"));
    expect(store.getState().history).toHaveLength(1);
    failMarkWrites(db, "DELETE");
    expect(store.getState().clearGrid()).toEqual(FAILED);
    expect(store.getState().saveFailed).toBe(true);
    expect(store.getState().history).toHaveLength(1);
    allowMarkWrites(db, "DELETE");
    expect(store.getState().clearGrid()).toEqual({ kind: "saved" });
    expect(store.getState().saveFailed).toBe(false);
    expect(store.getState().history).toHaveLength(2);
    expect(savedMarks(db, matchId)).toEqual([]);
    expect(store.getState().grid?.marks).toEqual({});
  });

  it("RF-092: a clear that fails twice in a row stays saveFailed with nothing published", () => {
    const session = threeXInP1();
    const { store, db, matchId } = session;
    failMarkWrites(db, "DELETE");
    store.getState().clearGrid();
    const before = snapshotOf(store, db, matchId);
    expect(store.getState().clearGrid()).toEqual(FAILED);
    expectNothingChanged(session, before);
  });
});
