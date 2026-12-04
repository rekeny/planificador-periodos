// T012: the lock is never saved and ends when the coach leaves the match or the app is closed (RF-108,
// RF-109, E-059). The store is real, on a real in-memory database. The lock itself is in
// match-session-store.lock.test.ts.
import {
  afterRestart,
  busySession,
} from "../../tests/support/match-session-lock";
import {
  cellAt,
  fillColumn,
  openedSession,
  savedMarks,
} from "../../tests/support/match-session-marks";

describe("match session, lock and unlock: leaving the match", () => {
  it("RF-108 E-059: locked, a new store on the same database (the app closed and opened) is unlocked, with every mark as before and nothing to undo", () => {
    const session = busySession();
    session.store.getState().lock();
    const grid = session.store.getState().grid;
    const fresh = afterRestart(session);
    expect(fresh.locked).toBe(false);
    expect(fresh.grid).toEqual(grid);
    expect(fresh.history).toEqual([]);
    expect(fresh.view?.canUndo).toBe(false);
    // The first store is still locked: the lock was never written anywhere.
    expect(session.store.getState().locked).toBe(true);
  });

  it("RF-108: locked, closeMatch() then openMatch() of the same match is unlocked with an empty history; closeMatch() alone leaves it false", () => {
    const { store, matchId } = busySession();
    store.getState().lock();
    expect(store.getState().history).toHaveLength(1);
    store.getState().closeMatch();
    expect(store.getState().locked).toBe(false);
    expect(store.getState().status).toBe("closed");
    store.getState().openMatch(matchId);
    expect(store.getState().status).toBe("open");
    expect(store.getState().locked).toBe(false);
    expect(store.getState().history).toEqual([]);
  });

  it("RF-108: locked, openMatch() of the same match without closing it is unlocked too", () => {
    const { store, matchId } = busySession();
    store.getState().lock();
    store.getState().openMatch(matchId);
    expect(store.getState().locked).toBe(false);
  });
});

describe("match session, lock: marks in the database", () => {
  it("RF-108 RF-109: after lock() and unlock() the saved marks are those of the plain tap and nothing else was written", () => {
    const { store, db, matchId, entryIds } = openedSession(
      8,
      fillColumn("P1", [0]),
    );
    store.getState().tapCell(cellAt(entryIds[1] ?? 0, "P1"));
    const saved = savedMarks(db, matchId);
    store.getState().lock();
    store.getState().unlock();
    expect(savedMarks(db, matchId)).toEqual(saved);
    expect(saved).toHaveLength(2);
  });
});
