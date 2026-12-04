// T012: the lock of the match screen lives in the session store (RF-102, RF-103, RF-108, RF-109,
// E-052, E-058, E-059, E-063). lock() sets `locked` only with the match open and no question pending,
// unlock() clears it, neither reads or writes anything or changes what is published, and opening or
// closing a match leaves it false. The store is real, on a real in-memory database. What the guarded
// actions refuse is in match-session-store.lock.blocked.test.ts, the whole-session property in
// match-session-store.sequences.properties.test.ts.
import { matchAndCallUp } from "../../tests/support/match-session-clear";
import {
  sessionWith,
  type MatchSessionStore,
} from "../../tests/support/match-session-fixtures";
import {
  busySession,
  callsOf,
  everyRepositorySpy,
  everythingOf,
  GUARDED,
} from "../../tests/support/match-session-lock";
import {
  cellAt,
  mostStarters,
  openedSession,
  savedMarks,
} from "../../tests/support/match-session-marks";
import {
  FULL_P2,
  P3_WITH_SUB,
} from "../../tests/support/match-session-questions";

const SAVED = { kind: "saved" };
const gridOf = (store: MatchSessionStore) => {
  const { grid } = store.getState();
  if (grid === null) throw new Error("The match is not open");
  return grid;
};
const UNCHANGED = { kind: "unchanged" };

afterEach(() => jest.restoreAllMocks());

describe("match session, lock and unlock: what they do", () => {
  it("RF-102 RF-103 E-052: with 3 X in P1, a locked tap on an empty cell and on an X is unchanged and P1 keeps its 3 X in memory and on disk", () => {
    const { store, db, matchId, entryIds } = busySession();
    const before = savedMarks(db, matchId);
    store.getState().lock();
    expect(store.getState().locked).toBe(true);
    expect(store.getState().tapCell(cellAt(entryIds[5] ?? 0, "P1"))).toEqual(
      UNCHANGED,
    );
    expect(store.getState().tapCell(cellAt(entryIds[0] ?? 0, "P1"))).toEqual(
      UNCHANGED,
    );
    expect(store.getState().pending).toBeNull();
    const starters = Object.entries(store.getState().grid?.marks ?? {}).filter(
      ([key, mark]) => key.endsWith(":P1") && mark === "starter",
    );
    expect(starters).toHaveLength(3);
    expect(savedMarks(db, matchId)).toEqual(before);
    expect(store.getState().history).toHaveLength(1);
  });

  it.each([false, true])(
    "RF-102 RF-108 RF-109: lock() and unlock() change `locked` and nothing else: same grid, warnings, view and history, saveFailed as it was (%s), no repository call, the database unchanged",
    (failedBefore) => {
      const session = busySession(failedBefore);
      const { store, db, matchId } = session;
      const stateBefore = store.getState();
      const databaseBefore = {
        ...matchAndCallUp(db, matchId),
        marks: savedMarks(db, matchId),
      };
      const everything = everythingOf(session);
      const spies = everyRepositorySpy();
      store.getState().lock();
      const locked = store.getState();
      expect(locked.locked).toBe(true);
      store.getState().unlock();
      const unlocked = store.getState();
      expect(unlocked.locked).toBe(false);
      for (const state of [locked, unlocked]) {
        expect(state.grid).toBe(stateBefore.grid);
        expect(state.warnings).toBe(stateBefore.warnings);
        expect(state.view).toBe(stateBefore.view);
        expect(state.history).toBe(stateBefore.history);
        expect(state.pending).toBeNull();
        expect(state.saveFailed).toBe(failedBefore);
      }
      expect(callsOf(spies)).toEqual({});
      expect(everythingOf(session)).toEqual({ ...everything, locked: false });
      expect({
        ...matchAndCallUp(db, matchId),
        marks: savedMarks(db, matchId),
      }).toEqual(databaseBefore);
    },
  );
});

describe("match session, lock and unlock: boundaries", () => {
  it("RF-102: a new store starts unlocked, lock() twice is still locked and unlock() when unlocked does nothing", () => {
    const { store } = openedSession(8);
    expect(store.getState().locked).toBe(false);
    const before = store.getState();
    store.getState().unlock();
    expect(store.getState().locked).toBe(false);
    expect(store.getState().view).toBe(before.view);
    store.getState().lock();
    store.getState().lock();
    expect(store.getState().locked).toBe(true);
    store.getState().unlock();
    expect(store.getState().locked).toBe(false);
  });

  it("RF-102 RF-108: with the session closed, or the match not found, lock() leaves `locked` false", () => {
    const { store, matchId } = sessionWith([["Ana", "1"]]);
    expect(store.getState().status).toBe("closed");
    store.getState().lock();
    expect(store.getState().locked).toBe(false);
    store.getState().openMatch(matchId + 100);
    expect(store.getState().status).toBe("notFound");
    store.getState().lock();
    expect(store.getState().locked).toBe(false);
    store.getState().openMatch(matchId);
    store.getState().lock();
    expect(store.getState().locked).toBe(true);
  });
});

describe("match session, lock and unlock: outside the rules", () => {
  it("RF-102 RF-055: the lock never refuses what the regulations allow: after unlock() four periods for one player and 5 X in P1 are marked, and only a sixth X is not", () => {
    const { store, entryIds } = openedSession(10);
    const ids = (row: number) => entryIds[row] ?? 0;
    store.getState().lock();
    expect(store.getState().tapCell(cellAt(ids(0), "P1"))).toEqual(UNCHANGED);
    store.getState().unlock();
    for (const key of ["P1", "P2", "P3", "P4"] as const) {
      expect(store.getState().tapCell(cellAt(ids(0), key))).toEqual(SAVED);
    }
    for (const row of [1, 2, 3, 4]) {
      expect(store.getState().tapCell(cellAt(ids(row), "P1"))).toEqual(SAVED);
    }
    expect(mostStarters(gridOf(store))).toBe(5);
    // The sixth X is not marked: the app asks instead (RF-045).
    expect(store.getState().tapCell(cellAt(ids(5), "P1"))).toEqual(UNCHANGED);
    expect(store.getState().pending?.kind).toBe("subOrStarter");
    expect(mostStarters(gridOf(store))).toBe(5);
    expect(store.getState().history).toHaveLength(8);
  });
});

describe("match session, lock and unlock: sequences", () => {
  it("RF-109 E-058: tap Ana's P1, lock, unlock, undo: Ana's P1 is empty and the history had the same entries before and after the lock", () => {
    const { store, entryIds } = openedSession(8);
    const ana = cellAt(entryIds[0] ?? 0, "P1");
    store.getState().tapCell(ana);
    const history = store.getState().history;
    expect(history).toHaveLength(1);
    store.getState().lock();
    expect(store.getState().history).toEqual(history);
    store.getState().unlock();
    expect(store.getState().history).toEqual(history);
    expect(store.getState().undo()).toEqual(SAVED);
    expect(store.getState().grid?.marks).toEqual({});
    expect(store.getState().history).toEqual([]);
  });

  it.each(GUARDED.map(([name]) => name))(
    "RF-102: after unlock() %s works again",
    (name) => {
      const session = busySession();
      const act = GUARDED.find(([guarded]) => guarded === name)?.[1];
      session.store.getState().lock();
      expect(act?.(session)).toEqual(UNCHANGED);
      session.store.getState().unlock();
      const before = session.store.getState();
      act?.(session);
      const after = session.store.getState();
      // Every one of the ten changes the grid, or opens the menu of a long press.
      expect(after.grid !== before.grid || after.pending !== null).toBe(true);
    },
  );
});

type Kind =
  "subOrStarter" | "chooseReplaced" | "confirmRemoveStarter" | "cellMenu";
const KINDS: Kind[] = [
  "subOrStarter",
  "chooseReplaced",
  "confirmRemoveStarter",
  "cellMenu",
];

/** 8 players with P2 full (Ana's empty P2 asks), P3 full with a sub (Eva's P3 asks to remove), the question open. */
function questionOpen(kind: Kind) {
  const session = openedSession(8, [...FULL_P2, ...P3_WITH_SUB]);
  const { store, entryIds } = session;
  const ana = cellAt(entryIds[0] ?? 0, "P2");
  const eva = entryIds[4] ?? 0;
  const open: Record<Kind, () => void> = {
    subOrStarter: () => store.getState().tapCell(ana),
    chooseReplaced: () => {
      store.getState().tapCell(ana);
      store.getState().answerStarter();
    },
    confirmRemoveStarter: () => store.getState().tapCell(cellAt(eva, "P3")),
    cellMenu: () => store.getState().openCellMenu(cellAt(eva, "P2")),
  };
  open[kind]();
  expect(store.getState().pending?.kind).toBe(kind);
  return session;
}

describe("match session, lock and unlock: a question is open", () => {
  it.each(KINDS)(
    "RF-102 E-063: with %s open lock() leaves `locked` false and the question open; after cancelQuestion() lock() locks",
    (kind) => {
      const { store } = questionOpen(kind);
      const pending = store.getState().pending;
      store.getState().lock();
      expect(store.getState().locked).toBe(false);
      expect(store.getState().pending).toEqual(pending);
      store.getState().cancelQuestion();
      expect(store.getState().pending).toBeNull();
      store.getState().lock();
      expect(store.getState().locked).toBe(true);
      expect(store.getState().pending).toBeNull();
    },
  );
});
